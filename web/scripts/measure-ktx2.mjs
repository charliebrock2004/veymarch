// GX-B02: model texture memory and load time with veyrmarch.ff.ktx2 off and on, at one quality tier, plus the fallback
// when the transcoder cannot be fetched. Everything this prints is HEADLESS (software-rendered Chromium): the compressed
// format is whatever SwiftShader offers and the times are not device times.
//   npm run build && npm run preview &   then   node scripts/measure-ktx2.mjs [--url http://127.0.0.1:4173/] [--quality low] [--runs 3] [--out file.json]
import { writeFileSync } from "node:fs";
import { arg, open } from "./lib/harness.mjs";

const url = arg("url", "http://127.0.0.1:4173/"), quality = arg("quality", "low"), runs = +arg("runs", 3);
const MODELS = 2; // the player's body, and the skeletons of the castle (one shared atlas)

async function run(flag, { blockTranscoder = false } = {}) {
  const h = await open({ url, width: 960, height: 540, quality, storage: flag ? { "veyrmarch.ff.ktx2": "1" } : {}, seed: 7 });
  try {
    if (blockTranscoder) await h.ctx.route(/\/basis\//, (r) => r.abort());
    const t0 = Date.now();
    await h.enter("Ktx");
    const toPlay = Date.now() - t0;
    await h.V("loadZone", "castle");
    await h.V("teleport", 1200, 0, "castle");
    const m0 = Date.now();
    let s = await h.V("modelTextures");
    for (let i = 0; i < 240 && s.textures.length < MODELS; i++) { await h.page.waitForTimeout(500); s = await h.V("modelTextures"); }
    await h.settle(6);
    s = await h.V("modelTextures");
    const fetched = await h.page.evaluate(() => performance.getEntriesByType("resource").filter((e) => /\.(glb|ktx2|wasm)$|basis_transcoder/.test(e.name))
      .map((e) => ({ file: new URL(e.name).pathname, bytes: e.encodedBodySize, ms: Math.round(e.duration) })));
    return {
      flag, blockTranscoder, toPlayMs: toPlay, modelTexturesReadyMs: Date.now() - m0,
      modelTextureBytes: s.textures.reduce((a, t) => a + t.bytes, 0), textures: s.textures, ktx2: s.ktx2,
      rendererTextures: (await h.V("perf")).tex, fetched, otherHosts: fetched.filter((f) => !f.file.startsWith("/")).length,
      errors: h.errors.filter((e) => !/basis|KTX2|ERR_FAILED/i.test(e) || !blockTranscoder),
    };
  } finally { await h.browser.close(); }
}

const out = { label: "HEADLESS", quality, renderer: "Chromium headless, ANGLE on SwiftShader (software)", runs: [] };
for (let i = 0; i < runs; i++) for (const flag of [false, true]) {
  const r = await run(flag);
  out.runs.push(r);
  console.log(`HEADLESS ${quality} ktx2=${flag ? "on " : "off"} run ${i + 1}: model textures ${(r.modelTextureBytes / 1048576).toFixed(2)} MB in ${r.textures.length} (${r.textures.map((t) => `${t.width}px ${t.format}`).join(", ")}); to play ${r.toPlayMs} ms; castle models ready ${r.modelTexturesReadyMs} ms; renderer textures ${r.rendererTextures}; ktx2 loaded ${r.ktx2.loaded.length} failed ${r.ktx2.failed.length}; errors ${r.errors.length}`);
}
const fb = await run(true, { blockTranscoder: true });
out.fallback = fb;
console.log(`HEADLESS fallback (transcoder blocked): ktx2 failed ${fb.ktx2.failed.length}, loaded ${fb.ktx2.loaded.length}; textures ${fb.textures.map((t) => `${t.width}px ${t.format}`).join(", ")}`);
if (arg("out", "")) writeFileSync(arg("out", ""), JSON.stringify(out, null, 2) + "\n");
const on = out.runs.filter((r) => r.flag), off = out.runs.filter((r) => !r.flag);
const bad = [];
if (off.some((r) => r.ktx2.enabled || r.textures.some((t) => t.format !== "rgba8"))) bad.push("flag off still used KTX2");
if (on.some((r) => !r.ktx2.loaded.length || r.ktx2.failed.length || r.textures.some((t) => t.format === "rgba8"))) bad.push("flag on did not use KTX2 for every model texture");
if (!fb.ktx2.failed.length || fb.textures.some((t) => t.format !== "rgba8") || fb.textures.length < MODELS) bad.push("no fallback to the embedded image");
if (out.runs.some((r) => r.errors.length)) bad.push("page errors: " + out.runs.flatMap((r) => r.errors).slice(0, 3).join(" | "));
if (bad.length) { console.error("FAIL " + bad.join("; ")); process.exit(1); }
