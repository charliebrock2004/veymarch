# Audio manifest

The recorded soundtrack: what the two supplied pieces are, how they were examined, where each is used and why, and how to add more.

Code: `web/src/audio/manifest.ts` (data), `web/src/audio/director.ts` (which piece, when; no browser APIs), `web/src/audio/player.ts` (media elements on the game's existing `AudioContext`). The game's existing synthesised music (`web/src/game/engine/music.ts`) is unchanged and still scores every scene no recorded cue claims.

## How the pieces were examined

Nobody listened to them. The files were measured with `ffprobe`, `ffmpeg` (`ebur128`, `silencedetect`, `astats`) and a short numpy script (RMS envelope in 1 s windows, spectrum of the first and last 10 s, chroma correlation between head and tail). Every statement below about how a piece "begins" or "ends" is a reading of those numbers, not a musical judgement. The owner should confirm the choices by ear.

## Source assets

Supplied by the project owner in `Veyrmarch new.zip`, made with ElevenLabs. Kept byte-for-byte in `Docs/audio/source/` (outside `web/public`, so they are not shipped to players).

| File | SHA-256 | Format | Length |
|---|---|---|---|
| `Veyrmarch Chronicle.mp3` | `5a5eaef54a40ed423f3a6631687545ae6b54445952ae052dd04e134cc0063f4d` | MP3, stereo, 44.1 kHz, 192 kbps | 348.03 s (5:48) |
| `The Forgotten Kingdom.mp3` | `f8fb16f68cd040f5dc262045e4346880b9ef9378057cdc4f37fad4499eca3a12` | MP3, stereo, 44.1 kHz, 192 kbps | 155.04 s (2:35) |

### Rights (open)

The asset gate (`Docs/art/ASSET_GATE.md`, rule `rights`) fails these four delivery files. They are registered with `web_delivery_ok` = `unknown` because the repository holds no record of the ElevenLabs plan and terms under which the owner made them, and the gate accepts only `yes` (CC0, written for the project, or commissioned with full rights) or `confirmed` with the licensor's written confirmation on file. No exception was added: the gate forbids one for a new asset. To pass, the owner supplies that evidence (for example the ElevenLabs account plan at the time of generation and the terms granting commercial use), it is committed, and the rows are changed to `confirmed` with `rights_evidence` naming the file.

## Measurements

| | Veyrmarch Chronicle | The Forgotten Kingdom |
|---|---|---|
| Integrated loudness | -13.2 LUFS | -12.6 LUFS |
| Loudness range | 23.7 LU | 5.6 LU |
| True peak | -0.1 dBFS | -0.2 dBFS |
| Silence at the start | 0.99 s | 0.60 s |
| Ending | fades out by itself; digital silence from about 346.3 s | still near full level in the last quarter second; no fade, no tail |
| Head/tail chroma correlation | 0.66 | 0.91 |

## Loop suitability

Neither piece is looped end to start.

- **Veyrmarch Chronicle** has a wide dynamic range, a silent second at the start and a composed fade at the end. It is a through-composed piece with a beginning and an end. Joining its end to its start would put a quiet fade against a silent lead-in: audible, and not what was written.
- **The Forgotten Kingdom** is steadier and its head and tail are harmonically close, but it starts from 0.6 s of silence and stops at full level without a tail. No measurement here shows that the last bar leads into the first, and a join cannot be checked without ears. A hard loop was therefore not made.

Instead each piece plays to its end, then there is a pause of silence (the world's own ambience carries on), then the next piece in the cue's list begins. The Forgotten Kingdom gets a 5 s fade-out applied by the player at its end because the recording stops abruptly; Veyrmarch Chronicle is left alone.

## Where each piece is used

| Cue | When | Playlist | Pause between pieces |
|---|---|---|---|
| `menu` | title screen and character creation | Veyrmarch Chronicle | 6 s |
| `world` | in the world, out of doors, no boss fight (including bag, map, journal, shop, pause, talk, death) | The Forgotten Kingdom, then Veyrmarch Chronicle, repeating | 20 s |

- Veyrmarch Chronicle is the main theme: it opens the game on the menu and returns in the world rotation.
- The Forgotten Kingdom is exploration music: its narrow loudness range sits under play without swelling over it.
- Dungeons (`indoor` zones), boss fights and the ending keep their existing synthesised themes. There is no recorded music for them, and none was invented.
- A piece that both cues share is not restarted when the scene moves between them: starting a game from the title lets Veyrmarch Chronicle play on, and returning to the title does the same.

## Behaviour

- **Autoplay.** Nothing is created, fetched or played until the first pointer, touch or key event. If the browser still refuses `play()`, the player waits for the next gesture and the piece keeps its place in the list.
- **One piece at a time.** Two pieces overlap only during a 2 s crossfade.
- **No restarts.** Changing zone or region, opening any menu, dying and waking do not change the cue. A cue change must hold for 1.5 s before it is acted on, so a door threshold does not flap.
- **Boss fights and dungeons.** The recorded piece fades out and is paused in place; the synthesised theme takes over. Coming back within 10 minutes resumes it from where it was; later than that, or within 10 s of its end, the next piece starts instead.
- **Volumes.** Music and effects have separate sliders (as before). Music now also has its own on/off switch. The recorded bus bypasses the reverb and compressor used for the synthesised sound. Delivery files carry -1.5 dB of headroom and each track has a `gain` in the manifest (0.5 for both).
- **Preferences** are in `localStorage` under the existing keys `veyrmarch.muted`, `veyrmarch.vol.music`, `veyrmarch.vol.sfx`, plus one new key beside them, `veyrmarch.muted.music`. No save format changed.
- **Loading and memory.** Pieces are streamed through `<audio>` elements made only when a piece is due, never decoded whole into memory. A file is requested only when its piece is first due. A paused piece is kept for resuming; a finished or failed one is released.
- **Hidden tab.** Playback pauses when the page is hidden and resumes when it returns.
- **Failure.** If a file cannot be loaded, that piece is skipped; if no piece in the cue can play, the synthesised theme sounds.
- **Offline.** The service worker does not keep audio (media requests are range requests, which it passes through). Offline, the synthesised music plays as it did before.

## Delivery files

In `web/public/audio/music/`. Transcoded from the MP3s with ffmpeg, `volume=-1.5dB`, nothing trimmed. The Opus files are in an Ogg container because the asset checker lists `.opus` and not `.webm`.

| File | Codec | Size |
|---|---|---|
| `veyrmarch-chronicle.opus` | Opus 96 kbps | 4.2 MB |
| `veyrmarch-chronicle.m4a` | AAC-LC 128 kbps | 5.4 MB |
| `the-forgotten-kingdom.opus` | Opus 96 kbps | 1.9 MB |
| `the-forgotten-kingdom.m4a` | AAC-LC 128 kbps | 2.4 MB |

The player picks the first file the browser says it can play: Ogg/Opus, else M4A/AAC (older Safari). These are second-generation lossy encodes of a 192 kbps MP3; if lossless masters exist, re-encode from those.

```
ffmpeg -i "Docs/audio/source/NAME.mp3" -af volume=-1.5dB -c:a libopus -b:a 96k web/public/audio/music/name.opus
ffmpeg -i "Docs/audio/source/NAME.mp3" -af volume=-1.5dB -c:a aac -b:a 128k -movflags +faststart web/public/audio/music/name.m4a
```

## Adding a track

Data only; no player code changes.

1. Put the original in `Docs/audio/source/` and the two delivery files in `web/public/audio/music/`.
2. Add a row per delivery file to `Docs/art/ASSET_REGISTER.csv` (`npm run check:assets` fails otherwise).
3. Add an entry to `TRACKS` in `web/src/audio/manifest.ts` (title, files, source, length, gain, and an `outroFadeSec` if the recording stops abruptly).
4. Add it to an existing cue's `playlist`, or add a cue to `CUES`. Cues are tried in order and the first match wins, so put specific ones first:

```ts
{ id: "boss_cookie", when: { boss: ["cookie"] }, playlist: ["cookie_theme"], gapSec: 0 },
{ id: "combat", when: { modes: WORLD_MODES, combatMin: 0.5 }, playlist: ["skirmish"], gapSec: 0 },
{ id: "mire", when: { modes: WORLD_MODES, zones: ["mire"] }, playlist: ["mire_theme"], gapSec: 30 },
```

A cue can match on `modes`, `zones`, `regions`, `indoor`, `boss` (true, false or a list of boss ids) and `combatMin`. `validateManifest()` runs in `npm test` and rejects a cue naming a track that does not exist, or a track whose files are missing.

## Checks

- `web/src/audio/director.test.ts` (in `npm test`): selection and state logic against a fake deck.
- `web/scripts/music.mjs`: a real page in headless Chromium; gesture gating, one piece sounding, no restart across zone change, bag, pause, death, waking and return to title, settings kept across a reload. HEADLESS: it checks state and media-element clocks. It does not check what the music sounds like, levels, crossfade smoothness, or behaviour on iOS Safari or any real device.
