// Builds the item models in web/public/models from the CC0 KayKit packs.
//
//   node tools/item-models/build.mjs <sources-dir> <out-dir>
//
// <sources-dir> holds shallow clones of github.com/KayKit-Game-Assets/ KayKit-Dungeon-Remastered-1.0,
// KayKit-Medieval-Hexagon-Pack-1.0 and KayKit-Halloween-Bits-1.0 (each ships a CC0 LICENSE.txt), plus
// <sources-dir>/3dassets-weapons/ holding vendor-assets/3dassets/weapons/*.glb from the assets/free-packs branch.
// Needs @gltf-transform/core and pngjs (installed beside this folder, not a project dependency).
//
// Each output is one mesh, one material, COLOR_0 baked from the pack's palette atlas, no textures,
// centred on x/z and resting on y = 0, sized in metres for the game.
import path from "node:path";
import { flatten, merge, place, ground, write } from "./lib.mjs";

const [src, out] = process.argv.slice(2);
if (!src || !out) throw new Error("usage: build.mjs <sources-dir> <out-dir>");

const D = (n) => path.join(src, "KayKit-Dungeon-Remastered-1.0/addons/kaykit_dungeon_remastered/Assets/gltf", n + ".gltf.glb");
const DG = (n) => path.join(src, "KayKit-Dungeon-Remastered-1.0/addons/kaykit_dungeon_remastered/Assets/gltf", n + ".glb");
const H = (n) => path.join(src, "KayKit-Medieval-Hexagon-Pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf/decoration/props", n + ".gltf");
/** 3dassets.dev "Swords, Shields and Melee Arms" pack, from the assets/free-packs branch (vendor-assets/3dassets/weapons/) */
const V = (n) => path.join(src, "3dassets-weapons", "swords-shields-and-melee-arms-" + n + ".glb");
const W = (n) => path.join(src, "KayKit-Halloween-Bits-1.0/addons/kaykit_halloween_bits/Assets/gltf", n + ".gltf");

/** name -> parts. A part is a source file with its own scale (number or [x, y, z]), yaw and position, all in output metres. */
const MODELS = {
  shared_container_chest_a: [{ f: DG("chest"), scale: 0.56 }],
  shared_container_barrel_a: [{ f: D("barrel_large"), scale: 0.45 }],
  shared_container_crate_a: [{ f: D("box_large"), scale: 1 / 1.5 }],
  shared_container_trunk_a: [{ f: D("trunk_large_A"), scale: 0.75 }],
  shared_container_sack_a: [{ f: H("sack"), scale: 5 }],
  shared_container_weaponchest_a: [{ f: V("weapon-chest-72d816d5"), scale: 1.5 }],
  shared_prop_swordrack_a: [{ f: V("wall-sword-rack-15d9635d"), scale: 1 }],
  shared_misc_bucket_a: [{ f: H("bucket_empty"), scale: 2.2 }],
  shared_furniture_table_a: [{ f: D("table_medium"), scale: [0.75, 0.85, 0.45] }],
  shared_furniture_chair_a: [{ f: D("chair"), scale: 0.75 }],
  shared_furniture_bed_a: [{ f: D("bed_floor"), scale: [0.73, 0.7, 0.6], rotY: Math.PI }],
  shared_furniture_bench_a: [{ f: W("bench"), scale: 0.8 }],
  shared_furniture_workbench_a: [
    { f: D("table_medium"), scale: [1.3, 0.92, 0.5] },
    { f: D("candle_lit"), scale: 0.3, at: [-0.95, 0.92, 0.2] },
    { f: D("bottle_B_brown"), scale: 0.26, at: [0.2, 0.92, 0.28] },
  ],
  shared_furniture_workbench_b: [
    { f: D("table_medium"), scale: [0.74, 0.9, 0.31] },
    { f: D("candle_lit"), scale: 0.28, at: [-0.5, 0.9, 0.08] },
    { f: D("bottle_A_green"), scale: 0.24, at: [0.12, 0.9, -0.1] },
  ],
  shared_craft_alchemy_a: [
    { f: D("table_small"), scale: [1.34, 0.8, 0.7] },
    { f: D("bottle_A_green"), scale: 0.3, at: [-0.4, 0.8, 0.05] },
    { f: D("bottle_B_brown"), scale: 0.26, at: [-0.05, 0.8, -0.12] },
    { f: D("bottle_A_brown"), scale: 0.3, at: [0.5, 0.8, 0.1] },
    { f: D("candle_triple"), scale: 0.34, at: [0.2, 0.8, 0.18] },
  ],
  shared_light_torch_a: [{ f: D("torch_lit"), scale: 1 }],
  shared_light_lantern_a: [{ f: W("post_lantern"), scale: 0.7, rotY: Math.PI / 2 }],
};

for (const [name, parts] of Object.entries(MODELS)) {
  const placed = [];
  for (const p of parts) placed.push(place(await flatten(p.f), { scale: p.scale, rotY: p.rotY, at: p.at }));
  // the first part is the body: centred and grounded; the other parts keep the positions they were given
  const moved = placed.map((g, i) => (i === 0 ? ground(g) : g));
  const geo = merge(moved);
  await write(path.join(out, name + ".glb"), geo, name);
  console.log(name, geo.idx.length / 3, "tris");
}
