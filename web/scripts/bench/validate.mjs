// BENCH-01 method validation (Docs/perf/README.md §3): a static scene of ten shadow-casting boxes and one
// shadow-casting light, drawn through the game's own frame path, must report exactly the counts below by pass.
//   node scripts/bench/validate.mjs [--url http://127.0.0.1:4173/] [--tiers low,medium,high] [--learn]
// Counts are HEADLESS evidence; they do not depend on the GPU.
import { arg, open } from "../lib/harness.mjs";

const BOX = 12; // triangles in a box
// a full-screen pass is one call of one triangle; bloom is its 13 full-screen steps (threshold, 5 x 2 blurs, composite, blend)
export const EXPECTED = {
  low: { main: [10, 10 * BOX], shadow: [0, 0], ui: [0, 0] },
  medium: { main: [10, 10 * BOX], shadow: [10, 10 * BOX], ui: [0, 0], "post:0:input": [1, 1], "post:2:bloom": [13, 13], "post:3:output": [1, 1], "post:4:grade": [1, 1] },
  high: null,
};

let bad = 0;
for (const tier of arg("tiers", "low,medium,high").split(",")) {
  const h = await open({ url: arg("url", "http://127.0.0.1:4173/"), quality: tier, seed: 1, query: `?bench=1&freeze=1&seed=1&tier=${tier}` });
  try {
    await h.enter("Validate");
    await h.settle(30);
    const r = await h.V("validation");
    const got = Object.fromEntries(Object.entries(r.passes).map(([k, p]) => [k, [p.calls, p.tris]]));
    const want = EXPECTED[tier];
    const same = want && r.tier === tier && JSON.stringify(Object.entries(got).sort()) === JSON.stringify(Object.entries(want).sort());
    console.log(`${same ? "ok  " : "FAIL"} ${tier}: ${JSON.stringify(got)}${same ? "" : ` expected ${JSON.stringify(want)} (drawn at ${r.tier})`}`);
    if (!same && !process.argv.includes("--learn")) bad = 1;
  } catch (e) { console.log(`FAIL ${tier}: ${e.message}`); bad = 1; }
  await h.browser.close();
}
process.exit(bad);
