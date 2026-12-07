// Regenerate the checked-in kiln GLBs from the checked-in kiln/loom definitions.
// Usage: KILN_ROOT=/path/to/kiln LOOM_ROOT=/path/to/loom node web/scripts/build-reuse-assets.mjs
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(web, "scripts");
const kiln = process.env.KILN_ROOT;
const loom = process.env.LOOM_ROOT;
if (!kiln || !loom) throw new Error("Set KILN_ROOT and LOOM_ROOT to local checkouts of uilianks/kiln and uilianks/loom.");

const loomOut = join(root, "loom-materials", "out");
const kilnOut = join(root, "kiln-props", "out");
rmSync(loomOut, { recursive: true, force: true });
rmSync(kilnOut, { recursive: true, force: true });
execFileSync(process.execPath, [join(loom, "bin/loom.js"), "build", join(root, "loom-materials/veyrmarch.tx.js"), "--out", loomOut, "--size", "512", "--no-preview"], { stdio: "inherit" });
execFileSync(process.execPath, [join(kiln, "bin/kiln.js"), "build", join(root, "kiln-props/veyrmarch.kx.js"), "--out", kilnOut, "--no-preview"], { stdio: "inherit" });

const models = join(web, "public/models");
mkdirSync(models, { recursive: true });
for (const [name, file] of [["crate", "crate"], ["barrel", "barrel"], ["sack", "sack"], ["fence_segment", "fence"], ["market_post", "marketpost"], ["market_roof", "marketroof"], ["stall_counter", "stallcounter"], ["torch", "torch"], ["brazier", "brazier"], ["hay_bale", "haybale"], ["stone_trough", "trough"]]) {
  cpSync(join(kilnOut, "models", `${name}.glb`), join(models, `over_kiln_${file}_a.glb`));
}
cpSync(join(kilnOut, "village_kit.glb"), join(models, "over_kiln_kit_a.glb"));
const loomAssets = join(web, "src/game/assets/loom");
mkdirSync(loomAssets, { recursive: true });
for (const material of ["pale_stone", "dark_timber", "thatch", "cobble"]) {
  for (const map of ["albedo", "normal", "roughness", "metallic", "ao", "orm", "height", "emissive"]) {
    const source = join(loomOut, material, `${material}_${map}.png`);
    try { cpSync(source, join(loomAssets, `${material}_${map}.png`)); } catch { /* emissive is optional */ }
  }
}
console.log(`Copied ${12} kiln GLBs to ${models}`);
