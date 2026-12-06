// AUD: battle music and the Grave King's piece in a real page. Fighting brings in War of the Veyrmarch
// once, the world piece comes back where it left off, the Grave King's piece begins with his
// introduction and belongs to him alone.
//   node scripts/music-fight.mjs [--url http://127.0.0.1:4173/] [--out dir]
// HEADLESS: this proves state and flow in software-rendered Chromium. Nobody hears anything here.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { arg, open, OX } from "./lib/harness.mjs";

const out = arg("out", "");
if (out) mkdirSync(out, { recursive: true });
const url = arg("url", "http://127.0.0.1:4173/");
const h = await open({ url, width: 960, height: 540, quality: "low" });
const { V, page } = h;
const fails = [];
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails.push(what); };
const shot = (name) => (out ? page.screenshot({ path: join(out, `music-${name}.png`), timeout: 180000 }).catch(() => null) : null);
const music = () => V("music");
const sounding = (m) => (m?.decks ?? []).filter((d) => !d.paused);
const until = (fn, a, timeout = 180000) => page.waitForFunction(fn, a, { timeout, polling: 250 }).then(() => true, () => false);
const cueIs = (cue, timeout) => until((c) => { const m = window.__veyr.music(); return !!m && m.cue === c && (c === null ? m.decks.every((d) => d.paused) : m.decks.some((d) => !d.paused && d.time > 0.3)); }, cue, timeout);
const desc = (m) => `cue ${m?.cue}, track ${m?.track}, sounding ${sounding(m).map((d) => `${d.id} @ ${d.time.toFixed(1)}s`).join(" + ") || "none"}, starts ${JSON.stringify(m?.starts)}`;
try {
  await page.goto(url);
  await page.evaluate(() => localStorage.setItem("veyrmarch.muted", "0"));
  await page.reload();
  await page.waitForSelector(".vm-title");
  await until(() => window.__veyr?.state?.().mode === "title");
  await page.mouse.click(8, 8);
  await h.click("^Single Player");
  const inPlay = () => V("state").then((s) => s.mode === "play");
  for (let i = 0; i < 300 && !(await inPlay()); i++) {
    if (await page.$(".vm-creator")) { await page.fill(".vm-creator input", "Music").catch(() => {}); await h.click("^(Create|Wake in Hearthfen)$"); }
    else (await h.click("^(Continue|Play)$")) || (await h.click("^(New Character|New World|Create)"));
    await page.waitForTimeout(1500);
  }
  check(await inPlay(), "reaches the world");
  await h.settle(4);
  // a place with nothing that fights within 60 m
  await V("god", true);
  const CALM = new Set(["deer", "horse", "mouse"]);
  const p0 = await V("state");
  const foes = (await V("mobs")).filter((m) => !CALM.has(m.k));
  const far = (x, z) => Math.min(...foes.map((m) => Math.hypot(m.x - x, m.z - z)));
  let calm = null;
  for (let x = p0.x - 120; x <= p0.x + 120; x += 12) for (let z = p0.z - 120; z <= p0.z + 120; z += 12) if (!calm || far(x, z) > far(calm.x, calm.z)) calm = { x, z };
  check(foes.length > 0 && far(calm.x, calm.z) > 60, `a quiet place and a foe exist in the starting zone (${foes.length} foes, nearest to the quiet place ${far(calm.x, calm.z).toFixed(0)} m)`);
  await V("teleport", calm.x, calm.z, p0.zone);
  const calmed = await cueIs("world");
  // a slow runner can still be fading out a fight from the spawn point: wait for one piece, not a fixed 3 s
  const alone = () => until(() => window.__veyr.music().decks.filter((d) => !d.paused).length === 1, null, 60000);
  await alone();
  await page.waitForTimeout(3000);
  const m0 = await music();
  check(calmed && sounding(m0).length === 1, `away from any foe the world cue has the scene (${desc(m0)})`);
  const world = sounding(m0)[0];
  const war0 = m0.starts.war_of_the_veyrmarch ?? 0;

  // stand beside the nearest thing that fights
  const foe = (await V("mobs")).filter((m) => !CALM.has(m.k)).sort((a, b) => Math.hypot(a.x - p0.x, a.z - p0.z) - Math.hypot(b.x - p0.x, b.z - p0.z))[0];
  await V("teleport", foe.x, foe.z - 2, p0.zone);
  let fought = await cueIs("combat", 60000);
  // the foe may have wandered off between the reading and the teleport on a slow runner: go to where it is now
  for (let i = 0; i < 4 && !fought; i++) {
    const now = (await V("mobs")).filter((m) => !CALM.has(m.k)).sort((a, b) => Math.hypot(a.x - foe.x, a.z - foe.z) - Math.hypot(b.x - foe.x, b.z - foe.z))[0];
    await V("teleport", now.x, now.z - 2, p0.zone);
    fought = await cueIs("combat", 60000);
  }
  const m1 = await music();
  check(fought && m1.track === "war_of_the_veyrmarch", `a fight brings in War of the Veyrmarch (${desc(m1)})`);
  await page.waitForTimeout(6000);
  const m2 = await music();
  const on2 = sounding(m2);
  check(m2.starts.war_of_the_veyrmarch === war0 + 1 && on2.length === 1 && on2[0].id === "war_of_the_veyrmarch", `it is the only piece sounding and was started once (${desc(m2)})`);
  await shot("combat");

  // leave: the fight ends, the hold passes, the world piece carries on
  await V("teleport", calm.x, calm.z, p0.zone);
  const back = await cueIs("world");
  await alone();
  await page.waitForTimeout(3000);
  const m3 = await music();
  const on3 = sounding(m3);
  check(back && on3.length === 1 && on3[0].id === world?.id && on3[0].time > world?.time, `after the fight the world piece carries on from where it was (was ${world?.id} @ ${world?.time.toFixed(1)}s; ${desc(m3)})`);
  check(m3.starts.war_of_the_veyrmarch === war0 + 1, "the battle piece was not started again");

  // the Grave King: his piece from his introduction
  await V("loadZone", "citadel");
  await page.waitForTimeout(400);
  await V("teleport", OX.citadel, 103, "citadel");
  await V("face", 0);
  const intro = await until(() => { const b = window.__veyr.bossState("grave_king"); return !!b && b.st !== "idle"; });
  const king = await cueIs("grave_king");
  const m4 = await music();
  check(intro && king && m4.track === "the_grave_kings_awakening", `the Grave King's piece begins with his entrance (boss ${JSON.stringify((await V("bossState", "grave_king"))?.st)}; ${desc(m4)})`);
  await page.waitForTimeout(8000);
  const m5 = await music();
  const on5 = sounding(m5);
  check(on5.length === 1 && on5[0].id === "the_grave_kings_awakening" && m5.starts.the_grave_kings_awakening === 1, `it is the only piece sounding and was started once (${desc(m5)})`);
  await shot("grave-king");

  // another boss: no recorded piece, the synthesised theme has him
  await V("loadZone", "kennel");
  await page.waitForTimeout(400);
  await V("teleport", OX.kennel, 107, "kennel");
  await V("face", 0);
  await until(() => { const b = window.__veyr.bossState("boe"); return !!b && b.st !== "idle" && b.st !== "intro"; });
  const quiet = (await cueIs(null)) && (await until(() => window.__veyr.theme() === "boe", null, 60000));
  const m6 = await music();
  check(quiet && m6.track === null && (await V("theme")) === "boe", `Boe keeps his synthesised theme and no recorded piece sounds (theme ${await V("theme")}; ${desc(m6)})`);
  check(m6.starts.the_grave_kings_awakening === 1, "the Grave King's piece was not started for another boss");
} catch (e) { fails.push("harness: " + e.message); console.log("FAIL harness: " + e.message); }
const errs = h.errors.filter((e) => !/net::ERR_FAILED|Failed to load resource/.test(e));
check(errs.length === 0, `no page errors${errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""}`);
await h.browser.close();
process.exit(fails.length ? 1 : 0);
