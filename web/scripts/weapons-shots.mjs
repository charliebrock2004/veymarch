// Held weapon and tool screenshots at a normal gameplay angle (third person, behind the player), for before/after comparison.
//   node scripts/weapons-shots.mjs --url http://127.0.0.1:4173/ --out ./shots --tag after [--quality high] [--w 1280 --h 720]
// Each frame is the player wielding one item (plus a shield where listed), camera --cam metres back (default 3). Software WebGL: slow, colours near a phone GPU's.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const url = arg("url", "http://127.0.0.1:4173/"), out = arg("out", "./shots"), tag = arg("tag", "now"), quality = arg("quality", "high");
const YAWS = arg("yaws", "2.3").split(",").map(Number);
const W = +arg("w", 960), H = +arg("h", 440), only = arg("only", "");
import { open } from "./lib/harness.mjs";
mkdirSync(out, { recursive: true });

// [file name, main hand, off hand]
const SETS = [
  ["sword-iron", "wpn_iron_sword", null], ["sword-copper", "wpn_copper_sword", null], ["sword-steel", "wpn_steel_sword", null],
  ["sword-ember", "wpn_ember_sword", null], ["sword-blackiron", "wpn_blackiron_sword", null],
  ["greatsword", "wpn_steel_greatsword", null], ["dagger", "wpn_steel_dagger", null],
  ["axe-iron", "wpn_iron_axe", null], ["axe-war", "wpn_graveiron_axe", null], ["mace", "wpn_iron_mace", null],
  ["spear", "wpn_iron_spear", null], ["pick-iron", "wpn_iron_pick", null], ["pick-stone", "wpn_stone_pick", null],
  ["shield-stump", "wpn_iron_sword", "arm_stump_shield"], ["shield-kite", "wpn_iron_sword", "arm_steel_kite"],
  ["shield-bronze", "wpn_iron_sword", "arm_home_bronze_shield"],
];

const h = await open({ url, width: W, height: H, quality, touch: true });
const { page, V, errors } = h;
const stats = {};
try {
  await h.enter("Shots");
  await V("god", true);
  await page.addStyleTag({ content: '.vm-hud,.vm-touch,.vm-stick,.vm-tip,.vm-vignette,.vm-hint-overlay,.vm-toast,.vm-region{opacity:0!important}' });
  await V("setHour", 11);
  await V("teleport", 1.5, -16);
  await V("camDistance", +arg("cam", 3));
  for (const [name, main, off] of SETS) {
    if (only && !only.split(",").includes(name)) continue;
    await V("wield", main);
    if (off) await V("wield", off);
    for (const yaw of YAWS) {
      await V("face", yaw, 0.15);
      const f0 = (await V("state")).frameN;
      await page.waitForFunction((f) => window.__veyr.state().frameN > f + 10, f0, { timeout: 120000 });
      await page.waitForTimeout(600);
      await page.screenshot({ path: join(out, `${tag}-${name}${YAWS.length > 1 ? "-" + yaw : ""}.png`), timeout: 180000 });
    }
    stats[name] = await V("perf");
  }
} catch (e) { errors.push("harness: " + e.message); }
writeFileSync(join(out, `${tag}-stats.json`), JSON.stringify({ quality, stats, errors }, null, 2));
console.log(JSON.stringify({ quality, errors, sample: stats["sword-iron"] }));
await h.browser.close();
