// UI: the map. Opens from play (M, or the minimap), shows the land the player stands in with the
// player, the ways on and only what has been found, and still offers shrine travel only at a shrine.
//   node scripts/map.mjs [--url http://127.0.0.1:4173/] [--out dir]
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { arg, open } from "./lib/harness.mjs";

const out = arg("out", "");
if (out) mkdirSync(out, { recursive: true });
const url = arg("url", "http://127.0.0.1:4173/");
const fails = [];
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };
for (const [tag, width, height, touch] of [["desktop", 1280, 720, false], ["phone", 390, 844, true]]) {
  const h = await open({ url, width, height, quality: "low", touch });
  const { V, page } = h;
  try {
    await h.enter("Mapper");
    await V("god", true);
    const mode = async () => (await V("state")).mode;
    const read = () => page.evaluate(() => {
      const cv = document.querySelector(".vm-chart-cv");
      if (!cv) return null;
      const r = cv.getBoundingClientRect();
      const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
      let inked = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 10) inked++;
      const panel = document.querySelector(".vm-panel").getBoundingClientRect();
      return {
        w: r.width, h: r.height, inked, px: cv.width * cv.height, label: cv.getAttribute("aria-label"),
        name: document.querySelector(".vm-chart-name")?.textContent,
        lands: [...document.querySelectorAll(".vm-lands li")].map((l) => ({ t: l.textContent, here: l.classList.contains("here"), unseen: l.classList.contains("unseen") })),
        key: [...document.querySelectorAll(".vm-chart-key span")].map((s) => s.textContent),
        travel: [...document.querySelectorAll(".vm-craft button")].map((b) => b.disabled),
        fits: panel.left >= 0 && panel.right <= innerWidth && panel.top >= 0 && panel.bottom <= innerHeight,
        sideways: document.documentElement.scrollWidth > innerWidth,
      };
    });
    // open from the minimap
    await page.evaluate(() => document.querySelector(".vm-minimap")?.click());
    await page.waitForFunction(() => window.__veyr.state().mode === "map", null, { timeout: 60000 }).catch(() => {});
    check((await mode()) === "map", `${tag}: the minimap opens the map`);
    await page.waitForSelector(".vm-chart-cv", { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const m = await read();
    if (out) await page.screenshot({ path: join(out, `map-${tag}.png`), timeout: 180000 }).catch(() => null);
    check(!!m && m.w > 200 && m.h > 120 && m.inked > m.px * 0.05, `${tag}: a map is drawn (${m?.w?.toFixed(0)}×${m?.h?.toFixed(0)}, ${m ? ((m.inked / m.px) * 100).toFixed(0) : 0}% inked)`);
    if (m) {
      check(m.name === "Hearthfen & the Giant Forest", `${tag}: it names the land the player is in (${m.name})`);
      check(m.lands.length === 9 && m.lands.filter((l) => l.here).length === 1 && m.lands[0].here, `${tag}: nine lands in order, the current one marked`);
      check(m.lands.slice(1).every((l) => l.unseen && l.t === "Not yet reached"), `${tag}: lands not visited are not named (${m.lands.filter((l) => l.unseen).length} hidden)`);
      check(/Shrine found: Hearthfen bedroll/.test(m.label) && !/Ruined shrine/.test(m.label), `${tag}: only the shrine already found is on it`);
      check(/Way on: A way on/.test(m.label) && !/Cookie|Kingdom/.test(m.label), `${tag}: ways on are marked without naming lands not visited`);
      check(m.key.includes("You"), `${tag}: the key names the player's marker (${m.key.join(", ")})`);
      check(m.travel.length >= 6 && m.travel.every(Boolean), `${tag}: away from a shrine no travel is offered (${m.travel.length} buttons, all disabled)`);
      check(m.fits && !m.sideways, `${tag}: the panel fits the screen`);
    }
    await page.keyboard.press("KeyM");
    await page.waitForFunction(() => window.__veyr.state().mode === "play", null, { timeout: 60000 }).catch(() => {});
    check((await mode()) === "play", `${tag}: M closes it`);
    await page.keyboard.press("KeyM");
    await page.waitForFunction(() => window.__veyr.state().mode === "map", null, { timeout: 60000 }).catch(() => {});
    check((await mode()) === "map", `${tag}: M opens it`);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => window.__veyr.state().mode === "play", null, { timeout: 60000 }).catch(() => {});
    check((await mode()) === "play", `${tag}: Escape closes it`);
    check(h.errors.length === 0, `${tag}: no page errors${h.errors.length ? " (" + h.errors[0] + ")" : ""}`);
  } catch (e) { fails.push(`${tag} harness: ${e.message}`); console.log(`FAIL ${tag} harness: ${e.message}`); }
  await h.browser.close();
}
process.exit(fails.length ? 1 : 0);
