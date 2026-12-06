import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  effectiveDifficulty,
  parseDifficulty,
  scaleDmg,
  scaleHp,
} from "./difficulty.ts";

test("default difficulty is normal and unknown values fall back to normal", () => {
  assert.equal(DEFAULT_DIFFICULTY, "normal");
  assert.equal(parseDifficulty(null), "normal");
  assert.equal(parseDifficulty(undefined), "normal");
  assert.equal(parseDifficulty("nightmare"), "normal");
  assert.equal(parseDifficulty("story"), "story");
  assert.equal(parseDifficulty("hard"), "hard");
});

test("Story < Normal < Hard monotonically across foe/boss HP, damage, pace, attackers and heal cooldown", () => {
  const [s, n, h] = DIFFICULTY_ORDER.map((id) => DIFFICULTIES[id]);
  assert.ok(s.foeHp < n.foeHp && n.foeHp < h.foeHp);
  assert.ok(s.foeDmg < n.foeDmg && n.foeDmg < h.foeDmg);
  assert.ok(s.bossHp < n.bossHp && n.bossHp < h.bossHp);
  assert.ok(s.bossDmg < n.bossDmg && n.bossDmg < h.bossDmg);
  assert.ok(s.pace > n.pace && n.pace > h.pace);
  assert.ok(s.maxAttackers < n.maxAttackers && n.maxAttackers < h.maxAttackers);
  assert.ok(s.healCd < n.healCd && n.healCd < h.healCd);
  assert.equal(n.foeHp, 1);
  assert.equal(n.foeDmg, 1);
  assert.equal(n.bossHp, 1);
  assert.equal(n.bossDmg, 1);
});

test("shared online realms ignore client difficulty for bosses and shared foes", () => {
  for (const d of DIFFICULTY_ORDER) {
    const online = effectiveDifficulty(d, true);
    assert.equal(online.bossHp, 1, `${d} online bossHp must be realm value`);
    assert.equal(online.bossDmg, 1, `${d} online bossDmg must be realm value`);
    assert.equal(online.foeHp, 1, `${d} online foeHp must be realm value`);
    assert.equal(online.foeDmg, 1, `${d} online foeDmg must be realm value`);
    assert.equal(online.pace, 1);
    assert.equal(online.maxAttackers, DIFFICULTIES.normal.maxAttackers);
  }
  const soloHard = effectiveDifficulty("hard", false);
  assert.ok(soloHard.bossHp > 1 && soloHard.foeHp > 1 && soloHard.foeDmg > 1);
  const soloStory = effectiveDifficulty("story", false);
  assert.ok(soloStory.bossHp < 1 && soloStory.foeHp < 1 && soloStory.foeDmg < 1);
});

test("scaleHp and scaleDmg round cleanly and stay at least 1", () => {
  assert.equal(scaleHp(100, 1.35), 135);
  assert.equal(scaleHp(1, 0.1), 1);
  assert.equal(scaleDmg(10, 0.7), 7);
  assert.equal(scaleDmg(1, 0.2), 1);
});
