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
const timed = async (timings, stage, run) => {
  const start = performance.now();
  try { return await run(); }
  finally {
    const ms = Math.round(performance.now() - start);
    if (Array.isArray(timings[stage])) timings[stage].push(ms);
    else timings[stage] = ms;
  }
};
for (const [tag, width, height, touch] of [["desktop", 1280, 720, false], ["phone", 390, 844, true], ["phone-wide", 844, 390, true]]) {
  const timings = { open: null, "h.enter": null, coldOpenWait: null, settle: null, "gone()": [], "h.view": [], awaitNotice: [] };
  const errors = [];
  let h;
  try {
    h = await timed(timings, "open", () => open({ url, width, height, quality: "low", touch }));
    const { V, page } = h;
    page.on("pageerror", (error) => errors.push({ type: "pageerror", message: error.message }));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push({ type: "console", message: message.text() });
    });
    await timed(timings, "h.enter", () => h.enter("Notice"));
    await V("god", true);
    await V("teleport", 0, 40, "over");
    let woke = false;
    await timed(timings, "coldOpenWait", async () => {
      for (let i = 0; i < 300; i++) {
        const s = await V("state");
        const banner = await page.evaluate(() => document.querySelector(".vm-banner")?.textContent ?? "");
        if (s.hp > 50 && s.mode === "play" && s.region === "hearthfen" && Math.abs(s.z - 40) > 5 && banner.includes("THE MARCH MARKS YOU")) { woke = true; break; }
        await page.waitForTimeout(200);
      }
    });
    if (!woke) throw new Error("cold open did not finish in Hearthfen");
    await timed(timings, "settle", () => h.settle(10));
    const read = () => page.evaluate(() => {
      const box = (q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, font: parseFloat(getComputedStyle(e.querySelector("b") ?? e).fontSize), opacity: +c.opacity, pointerEvents: c.pointerEvents, text: e.textContent }; };
      return { place: box(".vm-place"), big: box(".vm-region"), W: innerWidth, H: innerHeight, others: [".vm-vitals", ".vm-topright", ".vm-minimap", ".vm-objective", ".vm-compass"].map((q) => ({ q, ...box(q) })).filter((o) => o.w) };
    });
    let watchNo = 0;
    const armWatch = async () => {
      const id = `${tag}-${++watchNo}`;
      await page.evaluate((key) => {
        const state = { first: null, events: [], removed: false };
        const visible = new WeakSet();
        const elements = new Set();
        const otherSelectors = [".vm-vitals", ".vm-topright", ".vm-minimap", ".vm-objective", ".vm-compass"];
        const box = (el) => {
          const r = el.getBoundingClientRect();
          const c = getComputedStyle(el);
          return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, font: parseFloat(getComputedStyle(el.querySelector("b") ?? el).fontSize), opacity: +c.opacity, pointerEvents: c.pointerEvents, text: el.textContent };
        };
        const capture = () => {
          for (const el of document.querySelectorAll(".vm-place")) {
            elements.add(el);
            const opacity = +getComputedStyle(el).opacity;
            if (opacity <= 0.5 || visible.has(el)) continue;
            visible.add(el);
            const snapshot = {
              ...box(el),
              at: performance.now(),
              others: otherSelectors.map((q) => {
                const other = document.querySelector(q);
                return other ? { q, ...box(other) } : null;
              }).filter(Boolean),
            };
            state.events.push(snapshot);
            if (!state.first) state.first = snapshot;
          }
          for (const el of elements) if (!el.isConnected) state.removed = true;
        };
        const observer = new MutationObserver(capture);
        observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
        let active = true;
        let raf = 0;
        const frame = () => {
          if (!active) return;
          capture();
          raf = requestAnimationFrame(frame);
        };
        window.__zoneNoticeWatches ??= {};
        window.__zoneNoticeWatches[key] = {
          read: () => { capture(); return { first: state.first, events: state.events, removed: state.removed }; },
          stop: () => { active = false; cancelAnimationFrame(raf); observer.disconnect(); capture(); return { first: state.first, events: state.events, removed: state.removed }; },
        };
        raf = requestAnimationFrame(frame);
      }, id);
      return id;
    };
    const watchData = (id) => page.evaluate((key) => window.__zoneNoticeWatches?.[key]?.read() ?? null, id);
    const stopWatch = (id) => page.evaluate((key) => window.__zoneNoticeWatches?.[key]?.stop() ?? null, id);
    const awaitNotice = (id, timeout = 120000) => page.waitForFunction((key) => !!window.__zoneNoticeWatches?.[key]?.read().first, id, { timeout, polling: 100 }).then(() => true, () => false);
    const gone = () => page.waitForFunction(() => !document.querySelector(".vm-place"), null, { timeout: 120000, polling: 100 }).then(() => true, () => false);
    const timedGone = () => timed(timings, "gone()", gone);
    const timedView = (...args) => timed(timings, "h.view", () => h.view(...args));
    const timedNotice = (id, timeout) => timed(timings, "awaitNotice", () => awaitNotice(id, timeout));
    await timedGone();
    const firstWatch = await armWatch();
    await timedView("kingdom", 0, 20);
    const up = await timedNotice(firstWatch);
    const firstSeen = (await watchData(firstWatch))?.first;
    const s = await read();
    if (out) await page.screenshot({ path: join(out, `zone-notice-${tag}.png`), timeout: 180000 }).catch(() => null);
    const p = s.place ?? firstSeen;
    const others = s.place ? s.others : firstSeen?.others ?? s.others;
    if (!(up && p && p.text.length > 2)) {
      let state;
      try {
        const current = await V("state");
        state = Object.fromEntries(["zone", "region", "mode", "hp", "x", "z", "frameN"].filter((key) => key in current).map((key) => [key, current[key]]));
      } catch (error) {
        state = { error: error.message };
      }
      const watch = await watchData(firstWatch).catch((error) => ({ error: error.message }));
      const dom = await page.evaluate(() => {
        const readElement = (selector) => {
          const element = document.querySelector(selector);
          return { exists: !!element, text: element?.textContent ?? null, opacity: element ? Number(getComputedStyle(element).opacity) : null };
        };
        return { place: readElement(".vm-place"), region: readElement(".vm-region") };
      }).catch((error) => ({ error: error.message }));
      console.log(`diag ${tag}: ${JSON.stringify({ state, watch, dom, timings, errors })}`);
    }
    check(up && !!p && p.text.length > 2, `${tag}: entering a region shows a location notice (${p?.text})`);
    check(!s.big, `${tag}: the large centred title is not shown`);
    if (p) {
      check(p.font <= 13 && p.h <= 28, `${tag}: it is one small line (${p.font}px text, ${p.h.toFixed(0)}px high)`);
      check(p.b < s.H * 0.3 && p.x >= 0 && p.r <= s.W, `${tag}: it sits in the top 30% of the screen, clear of the middle, and on screen (y ${p.y.toFixed(0)} to ${p.b.toFixed(0)} of ${s.H}; x ${p.x.toFixed(0)} to ${p.r.toFixed(0)} of ${s.W})`);
      const hit = others.filter((o) => p.x < o.r - 1 && o.x < p.r - 1 && p.y < o.b - 1 && o.y < p.b - 1).map((o) => o.q);
      check(hit.length === 0, `${tag}: it covers no other HUD box${hit.length ? " (" + hit.join(", ") + ")" : ""}`);
      check(p.pointerEvents === "none", `${tag}: it takes no clicks`);
    }
    const removed = await timedGone();
    const firstEnd = await stopWatch(firstWatch);
    check(removed && firstEnd?.first && firstEnd.removed, `${tag}: it fades and is removed`);
    // back over the boundary and in again: the same notice is not repeated
    const first = p?.text;
    const overWatch = await armWatch();
    await timedView("over", 0, 20);
    await timedNotice(overWatch, 15000);
    await timedGone();
    await stopWatch(overWatch);
    const reenterWatch = await armWatch();
    await timedView("kingdom", 0, 20);
    await page.waitForTimeout(3000);
    const repeated = (await stopWatch(reenterWatch))?.events.find((event) => event.text === first);
    const again = (await read()).place;
    check(!repeated && (!again || again.text !== first), `${tag}: re-entering the same region soon after does not repeat it (${repeated?.text ?? again?.text ?? "nothing shown"})`);
    check((await V("state")).zone === "kingdom", `${tag}: the zone change itself still happens`);
  } catch (e) { fails.push(`${tag} harness: ${e.message}`); console.log(`FAIL ${tag} harness: ${e.message}`); }
  finally {
    console.log(`timings ${tag}: ${JSON.stringify(timings)}`);
    if (h) {
      try { await h.browser.close(); }
      catch (e) { fails.push(`${tag} browser close: ${e.message}`); console.log(`FAIL ${tag} browser close: ${e.message}`); }
    }
  }
}
process.exit(fails.length ? 1 : 0);
