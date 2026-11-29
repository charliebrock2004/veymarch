// P0-11: saves captured from an earlier build (fixtures/e2e, written by scripts/e2e/capture.mjs) must load into
// today's schema, read back unchanged, and carry on with the step they were on.
//   node --experimental-strip-types --test server/fixtures.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { openDb } from "./db.mjs";
import { load, rpcOn, satisfy } from "./fixtures/e2e/lib.mjs";
import { QUESTS } from "../src/game/data/quests.ts";

const dir = new URL("./fixtures/e2e/", import.meta.url);
const files = readdirSync(dir).filter((f) => /^\d+-.*\.json$/.test(f)).sort();
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"));
const bag = (rows) => rows.map((i) => `${i.def}x${i.count}${i.equipped ? "e" : ""}`).sort();

test("every checkpoint save loads, reads back the same, and continues", async () => {
  assert.ok(files.length >= 30, "the fixtures are there");
  const db = await openDb();
  const pg = db.pg;
  const rpc = rpcOn(pg);
  for (const f of files) {
    const fx = read(f);
    const { p, char, world } = fx.ids;
    await pg.exec("delete from vm_worlds; delete from vm_players;");
    await load(pg, fx.tables);
    const was = fx.tables.vm_characters.find((c) => c.id === char);
    const got = await rpc("vm_character", { ...p, p_char: char });
    assert.deepEqual(got.quests, was.quests, f + ": quests");
    assert.equal(got.xp, was.xp, f + ": experience");
    assert.equal(got.name, was.name, f + ": name");
    assert.deepEqual(bag(got.items), bag(fx.tables.vm_items.filter((i) => i.character_id === char)), f + ": bag");
    const entered = await rpc("vm_enter", { ...p, p_world: world, p_char: char });
    const w = fx.tables.vm_worlds.find((x) => x.id === world);
    assert.deepEqual(entered.world.flags, w.flags, f + ": world flags");
    const mem = fx.tables.vm_members.find((m) => m.character_id === char);
    const me = (await pg.query("select x, z, zone from vm_members where world_id = $1 and character_id = $2", [world, char])).rows[0];
    assert.deepEqual([me.x, me.z, me.zone], [mem.x, mem.z, mem.zone], f + ": position");
    if (me.x !== null) {
      const hb = await rpc("vm_heartbeat", { ...p, p_world: world, p_char: char, p_x: me.x, p_z: me.z, p_yaw: 0, p_dungeon: me.zone === "castle", p_zone: me.zone });
      assert.ok(hb, f + ": heartbeat from where it stood");
    }
    for (const g of fx.tables.vm_grants)
      assert.equal((await pg.query("select 1 from vm_grants where world_id = $1 and boss = $2 and character_id = $3", [g.world_id, g.boss, g.character_id])).rows.length, 1, f + ": boss grant " + g.boss);
    if (fx.next) {
      const q = QUESTS.find((x) => x.id === fx.next.quest);
      assert.ok(q, f + ": the quest it was on still exists");
      const args = { ...p, p_world: world, p_char: char, p_quest: q.id };
      if (fx.next.start) {
        const r = await rpc("vm_quest", { ...args, p_op: "start" });
        assert.equal(r.quests[q.id].s, 0, f + ": starts the next quest");
      } else {
        assert.equal(got.quests[q.id].s, fx.next.step, f + ": on the step it was saved on");
        await satisfy(pg, { p, char, world }, q.steps[fx.next.step]);
        const r = await rpc("vm_quest", { ...args, p_op: "step" });
        assert.ok(r.done || r.step === fx.next.step + 1, f + ": the step completes");
      }
    }
  }
  await pg.close();
});

test("a save survives the schema and seed being applied over it again", async () => {
  const db = await openDb();
  const fx = read(files[files.length - 1]);
  const { p, char } = fx.ids;
  await load(db.pg, fx.tables);
  const rpc = rpcOn(db.pg);
  const before = await rpc("vm_character", { ...p, p_char: char });
  await db.pg.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  await db.pg.exec(readFileSync(new URL("./seed.sql", import.meta.url), "utf8"));
  const after = await rpc("vm_character", { ...p, p_char: char });
  assert.deepEqual(after.quests, before.quests);
  assert.deepEqual(bag(after.items), bag(before.items));
  assert.equal(after.xp, before.xp);
  await db.pg.close();
});

test("the device's own record keeps every field", async () => {
  const { codex } = read("codex.json");
  const store = new Map([["veyrmarch.codex.fixture", JSON.stringify(codex)]]);
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const { loadCodex } = await import("../src/game/data/codex.ts");
  const got = loadCodex("fixture");
  for (const [k, v] of Object.entries(codex)) assert.deepEqual(got[k], v, "codex." + k);
});
