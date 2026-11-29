// BENCH-01: renderer counts and screenshots for the fixed benchmark scenes (graphics spec §8).
//   node scripts/bench.mjs --quality low|medium|high --viewport 1280x720 [--url http://127.0.0.1:4173/] [--out dir] [--scenes a,b] [--gpu] [--seed n] [--check other.json] [--tolerance 0.02]
// Headless results are valid for counts and screenshots only, never for frame time.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
import { arg, open } from "./lib/harness.mjs";

// [name, zone, local x, z, yaw, hour]. The first six are the 2026-11-29 baseline views, in baseline order.
export const SCENES = [
  ["hearthfen_square", "over", 1.5, -16, 3.3, 10], ["forest_edge", "over", -4, 72, 0.1, 13], ["harrenvale", "kingdom", 0, 0, 0.5, 15],
  ["mire", "mire", 0, 0, 0.4, 14], ["keep", "keep", 0, 40, 0, 12], ["waste", "waste", 0, 0, 0.3, 13],
  ["nursery", "castle", 0, 40, 0, 12], ["kennels", "kennel", 0, 30, 0, 12], ["citadel_throne", "citadel", 0, 40, 0, 12],
];
const COUNTS = ["calls", "tris", "geos", "tex", "progs"];

const quality = arg("quality", "low"), viewport = arg("viewport", "1280x720"), only = arg("scenes", "");
const [W, H] = viewport.split("x").map(Number);
const commit = (() => { try { return execSync("git rev-parse --short HEAD").toString().trim(); } catch { return "nogit"; } })();
const out = arg("out", join("..", "Docs", "perf", "bench", `${new Date().toISOString().slice(0, 10)}-${commit}`));
// read before this run writes: a repeat on the same day and commit lands on the same file
const ref = arg("check", "");
const other = ref ? JSON.parse(readFileSync(ref, "utf8")).scenes : null;
mkdirSync(out, { recursive: true });
const tag = `${quality}-${viewport}`;
const h = await open({ url: arg("url", "http://127.0.0.1:4173/"), width: W, height: H, quality, gpu: process.argv.includes("--gpu"), seed: Number(arg("seed", "1")) });
const res = { commit, quality, viewport: [W, H], renderer: process.argv.includes("--gpu") ? "gpu" : "swiftshader", scenes: {}, errors: h.errors };
// the tier the scene was really drawn at: a slow run can be stepped down by the game itself
const sample = async () => ({ ...(await h.V("perf")), heavy: await h.V("heavy", 20), tier: (await h.V("perfSample")).tier });
try {
  await h.enter("Bench");
  await h.V("god", true);
  await h.page.addStyleTag({ content: ".vm-hud,.vm-toast,.vm-region,.vm-hint,.vm-touch{opacity:0!important}" });
  // the tenth scene: the cold-open Kingsroad view, exactly where a new character wakes
  if (!only || only.split(",").includes("cold_open")) {
    await h.settle(10);
    res.scenes.cold_open = await sample();
    await h.page.screenshot({ path: join(out, `${tag}-cold_open.png`) });
  }
  for (const [name, zone, x, z, yaw, hour] of SCENES) {
    if (only && !only.split(",").includes(name)) continue;
    await h.view(zone, x, z, yaw, hour);
    res.scenes[name] = await sample();
    await h.page.screenshot({ path: join(out, `${tag}-${name}.png`) });
    console.error(name, JSON.stringify(COUNTS.map((k) => res.scenes[name][k])));
  }
} catch (e) { h.errors.push("harness: " + e.message); }
await h.browser.close();
for (const s of Object.values(res.scenes)) delete s.fps; // software-renderer throughput is not a measurement
writeFileSync(join(out, `${tag}.json`), JSON.stringify(res, null, 1));
console.log(JSON.stringify(Object.fromEntries(Object.entries(res.scenes).map(([k, v]) => [k, COUNTS.map((c) => v[c])]))));
let bad = res.errors.some((e) => e.startsWith("harness:")) ? 1 : 0;
for (const [name, s] of Object.entries(res.scenes)) if (s.tier !== quality) { console.error(`WRONG TIER ${name}: asked ${quality}, drawn at ${s.tier}`); bad = 1; }
if (other) {
  // particles, wandering mobs and late model loads run on wall-clock time, so counts repeat closely but not exactly
  const tol = Number(arg("tolerance", "0.02"));
  for (const [name, s] of Object.entries(res.scenes)) for (const c of COUNTS) {
    const o = other[name]?.[c];
    if (o !== undefined && Math.abs(o - s[c]) > (c === "progs" ? 0 : tol * Math.max(o, s[c]))) { console.error(`UNSTABLE ${name}.${c}: ${o} vs ${s[c]}`); bad = 1; }
  }
}
process.exit(bad);
