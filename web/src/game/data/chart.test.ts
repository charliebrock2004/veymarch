import { test } from "node:test";
import assert from "node:assert/strict";
import { chartOf, chartPoint } from "./chart.ts";
import { PORTALS, SHRINES, ZONES, ZONE_IDS, toWorld } from "./zones.ts";

const base = { zone: "over" as const, me: { x: 10, z: 20, yaw: 0 }, shrines: new Set(["hearthfen"]), visited: ["over"], objective: null, allies: [] };

test("the map shows only shrines already found, at their real positions", () => {
  const c = chartOf(base);
  const shown = c.marks.filter((m) => m.k === "shrine");
  assert.deepEqual(shown.map((m) => m.label), ["Hearthfen bedroll"]);
  const def = SHRINES.find((s) => s.id === "hearthfen")!;
  assert.deepEqual([shown[0].x, shown[0].z], [def.x, def.z]);
  const both = chartOf({ ...base, shrines: new Set(["hearthfen", "forest", "lodge"]) }).marks.filter((m) => m.k === "shrine");
  assert.deepEqual(both.map((m) => m.label).sort(), ["Hearthfen bedroll", "Ruined shrine"], "a shrine in another land is not drawn here");
});

test("a way to a land not yet visited is drawn without that land's name", () => {
  const c = chartOf(base);
  const ways = c.marks.filter((m) => m.k === "way");
  assert.ok(ways.length >= 2);
  assert.ok(ways.every((m) => m.label === "A way on"));
  const d = chartOf({ ...base, visited: ["over", "castle"] });
  assert.ok(d.marks.some((m) => m.k === "way" && m.label === ZONES.castle.name));
  assert.ok(d.marks.some((m) => m.k === "way" && m.label === "A way on"));
});

test("the nine lands keep their order and names; unvisited ones are flagged, the current one is marked", () => {
  const c = chartOf({ ...base, zone: "kingdom", me: { x: 3000, z: 0, yaw: 1 }, visited: ["over"] });
  assert.deepEqual(c.lands.map((l) => l.id), ZONE_IDS);
  assert.equal(c.lands.filter((l) => l.id !== "mine").length, 9);
  assert.equal(c.lands.at(-1)?.id, "mine", "the optional mine is appended without reordering the nine lands");
  assert.deepEqual(c.lands.filter((l) => l.visited).map((l) => l.id), ["over", "kingdom"]);
  assert.deepEqual(c.lands.filter((l) => l.here).map((l) => l.id), ["kingdom"]);
  for (const l of c.lands) assert.equal(l.name, ZONES[l.id].name);
  assert.deepEqual(c.me, { x: 0, z: 0, yaw: 1 }, "the player is placed in the land's own coordinates");
});

test("the objective is marked in this land, and only named by land when it is elsewhere", () => {
  const here = chartOf({ ...base, objective: { x: 50, z: 60, text: "Find Tanic" } });
  assert.deepEqual(here.marks.filter((m) => m.k === "goal"), [{ k: "goal", x: 50, z: 60, label: "Find Tanic" }]);
  assert.equal(here.goalElsewhere, null);
  const far = chartOf({ ...base, objective: { x: 3010, z: 0, text: "Reach Harrenvale" } });
  assert.equal(far.marks.filter((m) => m.k === "goal").length, 0);
  assert.equal(far.goalElsewhere, "a land not yet reached");
  assert.equal(chartOf({ ...base, visited: ["over", "kingdom"], objective: { x: 3010, z: 0, text: "x" } }).goalElsewhere, ZONES.kingdom.name);
});

test("companions in this land are marked; those elsewhere are listed, not placed", () => {
  const c = chartOf({ ...base, allies: [{ name: "Bryn", zone: "over", x: -20, z: 30 }, { name: "Odo", zone: "castle", x: 1200, z: 50 }] });
  assert.deepEqual(c.marks.filter((m) => m.k === "ally"), [{ k: "ally", x: -20, z: 30, label: "Bryn" }]);
  assert.deepEqual(c.alliesElsewhere, [{ name: "Odo", land: "another land" }]);
  assert.equal(chartOf(base).marks.filter((m) => m.k === "ally").length, 0);
});

test("everything drawn falls inside the picture, north up and +x to the left", () => {
  for (const id of ZONE_IDS) {
    const b = ZONES[id].bounds;
    for (const [x, z] of [[b.minX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ], [b.maxX, b.minZ]]) {
      const [px, py] = chartPoint(b, x, z, 300, 220);
      assert.ok(px >= 0 && px <= 300 && py >= 0 && py <= 220, `${id} ${x},${z} -> ${px},${py}`);
    }
  }
  const b = ZONES.kingdom.bounds;
  assert.ok(chartPoint(b, 0, 100, 300, 220)[1] < chartPoint(b, 0, -100, 300, 220)[1]);
  assert.ok(chartPoint(b, 100, 0, 300, 220)[0] < chartPoint(b, -100, 0, 300, 220)[0]);
});

test("an objective reached through a door is named by its land, not marked at the door", () => {
  const p = PORTALS.find((x) => x.from === "over")!;
  const w = toWorld("over", p.x, p.z);
  const c = chartOf({ zone: "over", me: { x: 0, z: 0, yaw: 0 }, shrines: new Set(), visited: ["over", p.to], objective: { x: w.x, z: w.z, text: "Go on", land: p.to }, allies: [] });
  assert.equal(c.marks.some((m) => m.k === "goal"), false);
  assert.equal(c.goalElsewhere, ZONES[p.to].name);
});
