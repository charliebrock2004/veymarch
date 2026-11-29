import { CUES, TRACKS, cueMatches, type CueDef, type Scene, type TrackDef } from "./manifest.ts";

/**
 * Decides which recorded track should be sounding. Knows nothing about the browser: it gives
 * orders to a Deck (player.ts in the game, a recorder in the tests) and is told when a track
 * ends, fails to load, or is refused by the autoplay policy.
 *
 * The rules: nothing before a user gesture; one track at a time (two only while crossfading);
 * a track that the new scene's cue also lists carries on untouched; a track that is interrupted
 * is parked and picked up where it left off if its cue comes back soon; a finished track is
 * followed by a pause and then the next in the cue's list.
 */

export interface Deck {
  /** begin (or resume a parked) track at `from` seconds, fading in over `fadeSec` */
  play(id: string, from: number, fadeSec: number): void;
  /** fade out, pause and keep the place; any other parked track is let go */
  park(id: string, fadeSec: number): void;
  /** seconds into the track */
  position(id: string): number;
}

export type DirectorOpts = {
  tracks?: Record<string, TrackDef>;
  cues?: CueDef[];
  /** a new scene must hold this long before the music follows it */
  settleSec?: number;
  /** a parked track is resumed only if its cue returns within this time */
  resumeWithinSec?: number;
  crossfadeSec?: number;
};

export type DirectorState = {
  cue: string | null;
  track: string | null;
  /** true when the synthesised theme should sound instead */
  synth: boolean;
};

export class Director {
  private deck: Deck;
  private tracks: Record<string, TrackDef>;
  private cues: CueDef[];
  private settleSec: number;
  private resumeWithinSec: number;
  private crossfadeSec: number;
  private unlocked = false;
  private cur: { track: string; cue: string } | null = null;
  private parked: { track: string; pos: number; at: number } | null = null;
  /** the cue the music belongs to now (kept through the pause between tracks) */
  private active: string | null = null;
  private want: string | null = null;
  private wantSince = 0;
  private gapUntil: number | null = null;
  private next: Record<string, number> = {};
  private failed = new Set<string>();
  private now = 0;
  /** how many times each track has been started from its beginning or resumed (for tests and the debug hook) */
  readonly starts: Record<string, number> = {};

  constructor(deck: Deck, opts: DirectorOpts = {}) {
    this.deck = deck;
    this.tracks = opts.tracks ?? TRACKS;
    this.cues = opts.cues ?? CUES;
    this.settleSec = opts.settleSec ?? 1.5;
    this.resumeWithinSec = opts.resumeWithinSec ?? 600;
    this.crossfadeSec = opts.crossfadeSec ?? 2;
  }

  /** A user gesture has happened; playback may begin. */
  unlock() {
    this.unlocked = true;
  }

  /** The browser refused to play: wait for the next gesture. */
  blocked(id: string) {
    this.unlocked = false;
    if (this.cur?.track !== id) return;
    // it never sounded: it is still next in its list
    const cue = this.cues.find((c) => c.id === this.cur!.cue);
    if (cue) this.next[cue.id] = cue.playlist.indexOf(id);
    this.starts[id]--;
    this.cur = null;
  }

  /** The track played to its end. */
  ended(id: string) {
    if (this.cur?.track !== id) return;
    const cue = this.cues.find((c) => c.id === this.cur!.cue);
    this.cur = null;
    this.gapUntil = this.now + (cue?.gapSec ?? 0);
  }

  /** The track could not be loaded or decoded; it is not tried again this session. */
  fail(id: string) {
    this.failed.add(id);
    if (this.parked?.track === id) this.parked = null;
    if (this.cur?.track === id) {
      this.cur = null;
      this.gapUntil = this.now;
    }
  }

  private pick(scene: Scene): CueDef | null {
    for (const c of this.cues) {
      if (!cueMatches(c.when, scene)) continue;
      // a cue whose every track has failed gives the scene back to the synthesised theme
      return c.playlist.some((t) => !this.failed.has(t)) ? c : null;
    }
    return null;
  }

  private park(fadeSec: number) {
    if (!this.cur) return;
    const t = this.cur.track;
    this.parked = { track: t, pos: this.deck.position(t), at: this.now };
    this.deck.park(t, fadeSec);
    this.cur = null;
  }

  private start(cue: CueDef, crossfade: boolean) {
    const list = cue.playlist;
    const p = this.parked;
    let track: string | null = null;
    let from = 0;
    if (p && list.includes(p.track) && this.now - p.at <= this.resumeWithinSec && p.pos < this.tracks[p.track].durationSec - 10) {
      track = p.track;
      // the deck plays on through its fade-out, so it may be further along than when it was parked
      from = Math.max(p.pos, this.deck.position(p.track));
    } else {
      const i0 = this.next[cue.id] ?? 0;
      for (let k = 0; k < list.length && track === null; k++) {
        const t = list[(i0 + k) % list.length];
        if (!this.failed.has(t)) track = t;
      }
    }
    if (track === null) return;
    if (this.parked?.track === track) this.parked = null;
    this.next[cue.id] = (list.indexOf(track) + 1) % list.length;
    this.cur = { track, cue: cue.id };
    this.active = cue.id;
    this.gapUntil = null;
    this.starts[track] = (this.starts[track] ?? 0) + 1;
    // a track taken up from its beginning plays its own opening unless it is covering another's exit
    this.deck.play(track, from, from > 0 || crossfade ? this.crossfadeSec : 0);
  }

  /** Call every frame. `enabled` is false while music is muted or its volume is zero. */
  update(scene: Scene, now: number, enabled: boolean): DirectorState {
    this.now = now;
    if (!this.unlocked || !enabled) {
      this.park(0.4);
      this.want = null;
      return { cue: null, track: null, synth: true };
    }
    const cue = this.pick(scene);
    const id = cue?.id ?? null;
    if (id !== this.want) {
      this.want = id;
      this.wantSince = now;
    }
    // a boss fight takes the music at once; anything else has to hold for a moment first
    const settle = this.cur && !scene.boss ? this.settleSec : 0;
    if (id !== this.active && now - this.wantSince < settle) return this.state();
    if (!cue) {
      this.park(scene.boss ? 0.6 : this.crossfadeSec);
      this.active = null;
      this.gapUntil = null;
      return this.state();
    }
    if (this.cur) {
      if (cue.playlist.includes(this.cur.track)) {
        if (this.cur.cue !== cue.id) {
          this.cur.cue = cue.id;
          this.active = cue.id;
          this.next[cue.id] = (cue.playlist.indexOf(this.cur.track) + 1) % cue.playlist.length;
        }
      } else {
        this.park(this.crossfadeSec);
        this.start(cue, true);
      }
    } else if (this.active === cue.id && this.gapUntil !== null) {
      if (now >= this.gapUntil) this.start(cue, false);
    } else this.start(cue, this.active !== null);
    return this.state();
  }

  private state(): DirectorState {
    return { cue: this.active, track: this.cur?.track ?? null, synth: this.active === null };
  }
}
