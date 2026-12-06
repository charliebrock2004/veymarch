import assert from "node:assert/strict";
import test from "node:test";
import { BASE_RECIPES, PLAY_ITEMS, RECIPES } from "../data/items.ts";
import { BASE_STATIONS } from "../data/base-stations.ts";
import { LATER_ORES, ORES, SEAMS, seamDrops } from "../data/mining.ts";
import { learnRecipes } from "../rules.ts";
import { BUILD, emptyHomestead, placementIssue, readHomestead, storageSlots, type Piece } from "./homestead.ts";
import { baseCraftLock } from "./base-craft.ts";

test("every homestead recipe makes and takes real items, at a real station", () => {
  for (const r of BASE_RECIPES) {
    assert.ok(PLAY_ITEMS[r.out], r.id + " makes " + r.out);
    assert.ok(BASE_STATIONS[r.station], r.id + " at " + r.station);
    for (const i of r.inputs) assert.ok(PLAY_ITEMS[i.id] && i.n > 0, r.id + " takes " + i.id);
  }
  assert.equal(new Set(BASE_RECIPES.map((r) => r.id)).size, BASE_RECIPES.length);
  assert.equal(new Set([...BASE_RECIPES, ...RECIPES].map((r) => r.id)).size, BASE_RECIPES.length + RECIPES.length);
});

test("each later ore is smelted or used at home, and its seams are mined in the open lands and the mine", () => {
  const used = new Set(BASE_RECIPES.flatMap((r) => r.inputs.map((i) => i.id)));
  for (const ore of LATER_ORES) {
    assert.ok(used.has(ORES[ore].item), ore + " is used by some recipe");
    const zones = new Set(SEAMS.filter((s) => s.ore === ore).map((s) => s.zone));
    assert.ok(zones.has("mine") && zones.size >= 2, ore + " seams in " + [...zones]);
  }
  assert.deepEqual(seamDrops("tin", 2), [["mat_tin", 3], ["mat_stone", 1]]);
  assert.deepEqual(seamDrops("gold", 4), []);
});

test("bronze needs copper, tin and coal at a furnace", () => {
  const bronze = BASE_RECIPES.find((r) => r.id === "recipe_smelt_bronze")!;
  assert.equal(bronze.station, "base_furnace");
  assert.equal(bronze.n, 2);
  const actor = { zone: "over", x: 0, z: 0, level: 1 };
  assert.match(baseCraftLock(bronze, emptyHomestead(), actor, true)!, /Smelting Furnace/);
});

test("a recipe is discovered once every material it takes has been held, and stays known", () => {
  const known = new Set<string>();
  const held = new Set(["mat_copper", "mat_coal"]);
  const smelt = BASE_RECIPES.filter((r) => r.id === "recipe_smelt_bronze");
  assert.deepEqual(learnRecipes(smelt, known, (id) => held.has(id)), []);
  held.add("mat_tin");
  assert.deepEqual(learnRecipes(smelt, known, (id) => held.has(id)).map((r) => r.id), ["recipe_smelt_bronze"]);
  held.clear();
  assert.deepEqual(learnRecipes(smelt, known, () => false), []);
  assert.ok(known.has("recipe_smelt_bronze"));
  const hand = RECIPES.filter((r) => r.station === "hand");
  assert.equal(learnRecipes(hand, new Set(), () => false).length, hand.length);
});

test("storage comes in three sizes and old saves keep what their chests held", () => {
  assert.equal(storageSlots("chest"), 16);
  assert.equal(storageSlots("crate"), 8);
  assert.equal(storageSlots("strongbox"), 32);
  assert.equal(storageSlots("table"), 0);
  const plot = readHomestead({
    pieces: [{ kind: "chest", i: 1, j: 1, turn: 0 }, { kind: "strongbox", i: 3, j: 1, turn: 0 }, { kind: "table", i: 5, j: 1, turn: 0 }],
    chests: { "prop:1:1": [{ id: "mat_wood", n: 5 }], "prop:3:1": [{ id: "mat_tin", n: 9 }], "prop:5:1": [{ id: "mat_iron", n: 1 }] },
    bed: null,
  });
  assert.deepEqual(plot.chests, { "prop:1:1": [{ id: "mat_wood", n: 5 }], "prop:3:1": [{ id: "mat_tin", n: 9 }] });
});

test("every new piece costs real items, and a roof can rest on stone or a window", () => {
  for (const [kind, def] of Object.entries(BUILD)) for (const [id, n] of def.cost) assert.ok(PLAY_ITEMS[id] && n > 0, kind + " costs " + id);
  const roof: Piece = { kind: "roof", i: 2, j: 2, turn: 0 };
  assert.match(placementIssue(emptyHomestead(), roof)!, /needs a wall/);
  for (const wall of ["stone_wall", "window"]) {
    const plot = emptyHomestead();
    plot.pieces.push({ kind: wall, i: 2, j: 2, turn: 0 });
    assert.equal(placementIssue(plot, roof), null, wall);
  }
});
