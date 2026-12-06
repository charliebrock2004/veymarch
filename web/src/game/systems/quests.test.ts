import assert from "node:assert/strict";
import { test } from "node:test";
import { QUESTS } from "../data/quests.ts";
import { ITEMS } from "../data/items.ts";
import { NODE_DEFS, MOB_LOOT, MOB_SPAWNS } from "../data/world.ts";
import { PORTALS, ZONES, SHRINES, STATIONS } from "../data/zones.ts";
import { SHOPS } from "../data/shops.ts";
import { BOSSES, bossHp } from "../data/bosses.ts";
import { LEVEL_CAP, LEVEL_XP, levelOf, MOB_XP } from "../data/progression.ts";
import { RECIPES } from "../data/items.ts";
import { autoStarts, aheadDone, canStart, levelWarning, journal, looksDone, nextWork, npcBusiness, readyToStep, tracked, type QuestBook, type QuestCtx } from "./quests.ts";

const ctx = (o: Partial<QuestCtx> = {}): QuestCtx => ({
  level: 1, content: 2, zone: "over", x: 0, z: 0, count: () => 0, charFlag: () => false, worldFlag: () => false, kills: () => 0, boss: () => false, ...o,
});

test("a new character starts on the bell, and only the bell", () => {
  assert.deepEqual(autoStarts({}, 1), ["q_bell"]);
  const book: QuestBook = { q_bell: { s: 0, b: 0, done: false } };
  assert.equal(tracked(book)?.id, "q_bell");
  assert.deepEqual(autoStarts(book, 1), []);
  assert.deepEqual(autoStarts({ q_bell: { s: 3, b: 0, done: true } }, 1), ["q_cookie"]);
});

test("steps are judged from what the client can see", () => {
  const bell = QUESTS.find((q) => q.id === "q_bell")!;
  const edge = bell.steps[1];
  assert.equal(looksDone(edge, { s: 1, b: 0, done: false }, ctx()), false);
  // any edge counts, not only the knife
  assert.equal(looksDone(edge, { s: 1, b: 0, done: false }, ctx({ count: (id) => (id === "wpn_copper_sword" ? 1 : 0) })), true);
  const oath = QUESTS.find((q) => q.id === "q_oath")!;
  // kills count from when the step began
  assert.equal(looksDone(oath.steps[0], { s: 0, b: 3, done: false }, ctx({ kills: () => 7 })), false);
  assert.equal(looksDone(oath.steps[0], { s: 0, b: 3, done: false }, ctx({ kills: () => 8 })), true);
});

test("a veteran who already beat Cookie is not sent back to the castle door", () => {
  const book: QuestBook = { q_bell: { s: 3, b: 0, done: true }, q_cookie: { s: 0, b: 0, done: false } };
  const vet = ctx({ boss: (id) => id === "cookie", worldFlag: (f) => f === "cookie" || f === "slab" || f === "nursery" });
  assert.equal(aheadDone(QUESTS.find((q) => q.id === "q_cookie")!, book.q_cookie, vet), true);
  assert.deepEqual(readyToStep(book, vet), ["q_cookie"]);
});

test("NPCs offer quests, then take what they asked for", () => {
  const book: QuestBook = { q_gate: { s: 3, b: 0, done: true }, q_bell: { s: 3, b: 0, done: true }, q_cookie: { s: 4, b: 0, done: true } };
  const off = npcBusiness(book, "holt", 4, ctx());
  assert.equal(off?.kind, "offer");
  assert.equal(off?.kind === "offer" && off.quest.id, "q_coal");
  const active: QuestBook = { ...book, q_coal: { s: 0, b: 0, done: false } };
  const step = npcBusiness(active, "holt", 4, ctx({ count: (id) => (id === "mat_coal" ? 2 : 0) }));
  assert.equal(step?.kind === "step" && step.ready, false);
  const ready = npcBusiness(active, "holt", 4, ctx({ count: (id) => (id === "mat_coal" ? 4 : 0) }));
  assert.equal(ready?.kind === "step" && ready.ready, true);
  assert.ok(journal(active, ctx()).some((j) => j.id === "q_coal" && j.progress === "0/4"));
});

test("shared data is consistent: every id points at something real", () => {
  const item = (id: string) => assert.ok(ITEMS[id], "unknown item " + id);
  for (const q of QUESTS) {
    for (const r of q.requires) assert.ok(QUESTS.some((x) => x.id === r), q.id + " requires unknown " + r);
    for (const s of q.steps) {
      if (s.item) for (const id of s.item.split("|")) item(id);
      if (s.boss) assert.ok(BOSSES[s.boss], "unknown boss " + s.boss);
      if (s.zone) assert.ok(ZONES[s.zone], "unknown zone " + s.zone);
      if (s.kind) assert.ok(MOB_XP[s.kind] !== undefined, "no xp for " + s.kind);
    }
    for (const [id] of q.rewards.items) item(id);
  }
  for (const r of RECIPES) {
    item(r.out);
    for (const i of r.inputs) item(i.id);
  }
  for (const s of SHOPS) for (const [id] of s.stock) item(id);
  for (const b of Object.values(BOSSES)) for (const [id] of b.rewards) item(id);
  for (const [kind, list] of Object.entries(MOB_LOOT)) {
    assert.ok(MOB_XP[kind] !== undefined, "no xp for " + kind);
    for (const [id] of list) item(id);
  }
  for (const [, kind, , , zone] of MOB_SPAWNS) {
    assert.ok(MOB_LOOT[kind], "no loot table for " + kind);
    assert.ok(ZONES[zone]);
  }
  for (const n of NODE_DEFS) item(n.item);
  for (const p of PORTALS) assert.ok(ZONES[p.from] && ZONES[p.to]);
  for (const s of [...SHRINES, ...STATIONS]) assert.ok(ZONES[s.zone]);
  const keys = MOB_SPAWNS.map((s) => s[0]);
  assert.equal(new Set(keys).size, keys.length, "spawn keys are unique");
});

test("levels and boss health scale sensibly", () => {
  assert.equal(levelOf(0), 1);
  assert.equal(levelOf(LEVEL_XP[1]), 2);
  assert.equal(levelOf(1e9), LEVEL_CAP);
  assert.equal(bossHp(BOSSES.cookie, 1), 380);
  assert.equal(bossHp(BOSSES.cookie, 4), Math.round(380 * 2.8));
  assert.ok(bossHp(BOSSES.cookie, 4) < 380 * 4, "not four times");
});

// Between quests the HUD used to fall back to the old slice's "Walk the wheat · Harrenvale road,
// to Castellan Voss", pointing outside Harrenvale and waiting on a flag nothing sets.
const done = (...ids: string[]): QuestBook => Object.fromEntries(ids.map((id) => [id, { s: 9, b: 0, done: true }]));
const homes: Record<string, string> = { tanic: "over", sera: "over", mara: "over", penn: "over", voss: "kingdom", elspeth: "kingdom", holt: "kingdom", odo: "kingdom", aldo: "kingdom", maree: "kingdom", brannoc: "kingdom", phem: "mire", liss: "mire" };
const home = (id: string) => (homes[id] ?? null) as QuestCtx["zone"] | null;

test("between quests: the Green Gate starting by itself shows its first open step", () => {
  const w = nextWork(done("q_bell", "q_cookie"), ctx({ worldFlag: (f) => f === "gate" }), home);
  assert.equal(w?.kind, "auto");
  assert.equal(w?.quest.id, "q_gate");
  assert.equal(w?.kind === "auto" && w.step.text, "Walk the Kingsroad to Harrenvale");
});

test("Caldus's new party missions only surface when the realm has Chapter II", () => {
  const missions = QUESTS.filter((q) => q.chapter === 2);
  assert.deepEqual(missions.map((q) => q.id), ["q_last_drummer", "q_rib_causeway", "q_bone_gate_watch"]);
  for (const q of missions) {
    assert.equal(q.main, false);
    assert.equal(q.shared, true);
    assert.deepEqual(q.requires, ["q_keep"]);
    assert.ok(q.steps.length >= 2 && q.steps.length <= 5);
    assert.ok(q.steps.every((s) => ["reach", "kill", "talk"].includes(s.k)));
    for (const s of q.steps.filter((s) => s.k === "kill")) {
      assert.ok(MOB_SPAWNS.filter((m) => m[4] === "waste" && m[1] === s.kind).length >= s.n!);
    }
    const book = done(...QUESTS.filter((x) => x.id !== q.id).map((x) => x.id));
    const shut = ctx({ level: q.level, content: 1 });
    const open = ctx({ level: q.level, content: 2, zone: "waste", x: ZONES.waste.ox + q.steps[0].x!, z: q.steps[0].z });
    assert.equal(canStart({}, q, q.level, open.content), false);
    assert.equal(canStart(book, q, q.level - 1, open.content), false);
    assert.equal(npcBusiness(book, "caldus", q.level, shut), null);
    assert.equal(npcBusiness(book, "caldus", q.level, open)?.quest.id, q.id);
    assert.equal(nextWork(book, shut), null);
    assert.equal(nextWork(book, open)?.quest.id, q.id);
    const active = { ...book, [q.id]: { s: 0, b: 0, done: false } };
    assert.equal(tracked(active, shut.content), null);
    assert.equal(tracked(active, open.content)?.id, q.id);
    assert.deepEqual(readyToStep(active, { ...open, content: 1 }), []);
    assert.deepEqual(readyToStep(active, open), [q.id]);
    assert.ok(!journal(active, shut).some((j) => j.id === q.id));
    assert.ok(journal(active, open).some((j) => j.id === q.id));
  }
});

test("between quests: after the Green Gate, the Castellan's work in Harrenvale comes first", () => {
  const w = nextWork(done("q_bell", "q_cookie", "q_gate"), ctx({ level: 4, zone: "kingdom" }), home);
  assert.equal(w?.kind, "talk");
  assert.equal(w?.quest.giver, "voss");
});

test("between quests: below the advised level the main road is still offered, with its warning (CP-08)", () => {
  const book = done("q_bell", "q_cookie", "q_gate", "q_wolves", "q_mara", "q_penn");
  const w = nextWork(book, ctx({ level: 3, zone: "kingdom" }), home);
  assert.equal(w?.kind, "talk");
  assert.equal(w?.quest.id, "q_collar");
  assert.ok(canStart(book, w!.quest, 3));
  assert.match(levelWarning(w!.quest, 3) ?? "", /level 5 is advised/);
  assert.equal(levelWarning(w!.quest, 5), null);
});

test("CP-08: q_keep advises 10 and q_wasteland 14; side quests still refuse below their level", () => {
  const q = (id: string) => QUESTS.find((x) => x.id === id)!;
  assert.ok(canStart(done("q_causeway"), q("q_keep"), 9));
  assert.ok(levelWarning(q("q_keep"), 9));
  assert.equal(levelWarning(q("q_keep"), 10), null);
  assert.ok(canStart(done("q_keep"), q("q_wasteland"), 13));
  assert.ok(levelWarning(q("q_wasteland"), 13));
  assert.equal(levelWarning(q("q_wasteland"), 14), null);
  for (const s of QUESTS.filter((x) => !x.main && x.level > 1)) {
    assert.equal(canStart(done(...s.requires), s, s.level - 1), false, `${s.id} refuses`);
    assert.equal(levelWarning(s, s.level - 1), null);
  }
});

test("between quests: Hearthfen's side work is offered when nothing else can be taken", () => {
  const w = nextWork(done("q_bell", "q_cookie", "q_gate"), ctx({ level: 3, zone: "kingdom" }), home);
  assert.equal(w?.kind, "talk");
  assert.equal(home(w!.quest.giver), "over");
});

test("between quests: nothing left, nothing shown", () => {
  assert.equal(nextWork(done(...QUESTS.map((q) => q.id)), ctx({ level: 20 }), home), null);
});

test("the journal says which quests are party missions", () => {
  const book = { q_wolves: { s: 0, b: 0, done: false }, q_mara: { s: 0, b: 0, done: false } };
  const j = journal(book, ctx());
  assert.equal(j.find((e) => e.id === "q_wolves")?.shared, true);
  assert.equal(j.find((e) => e.id === "q_mara")?.shared, false);
});
