/**
 * Difficulty settings (GP-harder). Persisted locally in localStorage; default is the harder Normal.
 * Online in a shared world, bosses always use the realm's server-side HP and bosstune values so
 * no client can pick its own boss HP or soften a shared fight.
 */

export type Difficulty = "story" | "normal" | "hard";

export const DIFFICULTY_KEY = "veyrmarch.difficulty";
export const DEFAULT_DIFFICULTY: Difficulty = "normal";
export const DIFFICULTY_ORDER: readonly Difficulty[] = ["story", "normal", "hard"];

export type DifficultyDef = {
  id: Difficulty;
  label: string;
  desc: string;
  /** multiplies foe max health */
  foeHp: number;
  /** multiplies foe damage */
  foeDmg: number;
  /** multiplies solo boss max health (ignored for shared online bosses) */
  bossHp: number;
  /** multiplies solo boss damage (ignored for shared online bosses) */
  bossDmg: number;
  /** multiplies foe attack cooldowns: below 1 is faster */
  pace: number;
  /** max melee foes that may wind up on one player at once */
  maxAttackers: number;
  /** seconds between healing items while in combat */
  healCd: number;
};

export const DIFFICULTIES: Record<Difficulty, DifficultyDef> = {
  story: {
    id: "story",
    label: "Story",
    desc: "Forgiving blows and slower packs for taking in the March.",
    foeHp: 0.75,
    foeDmg: 0.7,
    bossHp: 0.75,
    bossDmg: 0.7,
    pace: 1.2,
    maxAttackers: 1,
    healCd: 2.5,
  },
  normal: {
    id: "normal",
    label: "Normal",
    desc: "The March as meant: packs flank, elites punish, healing takes a window.",
    foeHp: 1.0,
    foeDmg: 1.0,
    bossHp: 1.0,
    bossDmg: 1.0,
    pace: 1.0,
    maxAttackers: 2,
    healCd: 4.0,
  },
  hard: {
    id: "hard",
    label: "Hard",
    desc: "Relentless packs, brutal blows and tight healing windows.",
    foeHp: 1.35,
    foeDmg: 1.35,
    bossHp: 1.3,
    bossDmg: 1.3,
    pace: 0.85,
    maxAttackers: 3,
    healCd: 6.0,
  },
};

export function parseDifficulty(raw: string | null | undefined): Difficulty {
  return raw === "story" || raw === "normal" || raw === "hard" ? raw : DEFAULT_DIFFICULTY;
}

export type EffectiveDifficulty = {
  id: Difficulty;
  label: string;
  foeHp: number;
  foeDmg: number;
  bossHp: number;
  bossDmg: number;
  pace: number;
  maxAttackers: number;
  healCd: number;
};

/**
 * Effective combat multipliers. In a shared online realm (`sharedOnline = true`), bosses always
 * use the realm's own HP and bosstune values (bossHp = 1, bossDmg = 1); only solo/offline fights
 * scale boss health and blows by the local difficulty setting.
 */
export function effectiveDifficulty(d: Difficulty, sharedOnline = false): EffectiveDifficulty {
  const def = DIFFICULTIES[parseDifficulty(d)];
  if (!sharedOnline) {
    return {
      id: def.id,
      label: def.label,
      foeHp: def.foeHp,
      foeDmg: def.foeDmg,
      bossHp: def.bossHp,
      bossDmg: def.bossDmg,
      pace: def.pace,
      maxAttackers: def.maxAttackers,
      healCd: def.healCd,
    };
  }
  return {
    id: def.id,
    label: def.label,
    foeHp: 1,
    foeDmg: 1,
    bossHp: 1,
    bossDmg: 1,
    pace: 1,
    maxAttackers: DIFFICULTIES.normal.maxAttackers,
    healCd: def.healCd,
  };
}

/** Scales a base health pool by a multiplier, never below 1. */
export function scaleHp(base: number, mult: number): number {
  return Math.max(1, Math.round(base * mult));
}

/** Scales a base blow by a multiplier, never below 1. */
export function scaleDmg(base: number, mult: number): number {
  return Math.max(1, Math.round(base * mult));
}
