// UI: the location notice. Entering a region shows one small line under the compass, never the large
// centred title; it does not cover the middle of the screen, fades, and is not repeated on re-crossing.
//   node scripts/zone-notice.mjs [--url http://127.0.0.1:4173/] [--out dir]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { arg, open } from "./lib/harness.mjs";

const out = arg("out", "");
if (out) mkdirSync(out, { recursive: true });
const url = arg("url", "http://127.0.0.1:4173/");
const fails = [];
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };
for (const [tag, width, height, touch] of [["desktop", 1280, 720, false], ["phone", 390, 844, true], ["phone-wide", 844, 390, true]]) {
  const h = await open({ url, width, height, quality: "low", touch });
  const { V, page } = h;
  try {
    await h.enter("Notice");
    await V("god", true);
    const read = () => page.evaluate(() => {
      const box = (q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, font: parseFloat(getComputedStyle(e.querySelector("b") ?? e).fontSize), opacity: +c.opacity, text: e.textContent }; };
      return { place: box(".vm-place"), big: box(".vm-region"), W: innerWidth, H: innerHeight, others: [".vm-vitals", ".vm-topright", ".vm-minimap", ".vm-objective", ".vm-compass"].map((q) => ({ q, ...box(q) })).filter((o) => o.w) };
    });
    const appear = (timeout = 120000) => page.waitForFunction(() => { const e = document.querySelector(".vm-place"); return !!e && +getComputedStyle(e).opacity > 0.5; }, null, { timeout, polling: 100 }).then(() => true, () => false);
    const gone = () => page.waitForFunction(() => !document.querySelector(".vm-place"), null, { timeout: 120000, polling: 100 }).then(() => true, () => false);
    await gone();
    await h.view("kingdom", 0, 20);
    const up = await appear();
    const s = await read();
    if (out) await page.screenshot({ path: join(out, `zone-notice-${tag}.png`), timeout: 180000 }).catch(() => null);
    const p = s.place;
    check(up && !!p && p.text.length > 2, `${tag}: entering a region shows a location notice (${p?.text})`);
    check(!s.big, `${tag}: the large centred title is not shown`);
    if (p) {
      check(p.font <= 13 && p.h <= 28, `${tag}: it is one small line (${p.font}px text, ${p.h.toFixed(0)}px high)`);
      check(p.b < s.H * 0.3 && p.x >= 0 && p.r <= s.W, `${tag}: it sits in the top 30% of the screen, clear of the middle, and on screen (y ${p.y.toFixed(0)} to ${p.b.toFixed(0)} of ${s.H}; x ${p.x.toFixed(0)} to ${p.r.toFixed(0)} of ${s.W})`);
      const hit = s.others.filter((o) => p.x < o.r - 1 && o.x < p.r - 1 && p.y < o.b - 1 && o.y < p.b - 1).map((o) => o.q);
      check(hit.length === 0, `${tag}: it covers no other HUD box${hit.length ? " (" + hit.join(", ") + ")" : ""}`);
      check(await page.evaluate(() => { const e = document.querySelector(".vm-place"); return !e || getComputedStyle(e).pointerEvents === "none"; }), `${tag}: it takes no clicks`);
    }
    check(await gone(), `${tag}: it fades and is removed`);
    // back over the boundary and in again: the same notice is not repeated
    const first = p?.text;
    await h.view("over", 0, 20);
    await appear(15000);
    await gone();
    await h.view("kingdom", 0, 20);
    await page.waitForTimeout(3000);
    const again = (await read()).place;
    check(!again || again.text !== first, `${tag}: re-entering the same region soon after does not repeat it (${again?.text ?? "nothing shown"})`);
    check((await V("state")).zone === "kingdom", `${tag}: the zone change itself still happens`);
  } catch (e) { fails.push(`${tag} harness: ${e.message}`); console.log(`FAIL ${tag} harness: ${e.message}`); }
  await h.browser.close();
}
process.exit(fails.length ? 1 : 0);
