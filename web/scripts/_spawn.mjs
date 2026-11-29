import { open } from "/home/ubuntu/repos/veymarch/web/scripts/lib/harness.mjs";
const h = await open({ url: "http://127.0.0.1:4173/", width: 960, height: 540, quality: "low" });
const { V, page } = h;
await page.waitForSelector(".vm-title");
await h.click("^Single Player");
const inPlay = () => V("state").then((s) => s.mode === "play");
for (let i = 0; i < 300 && !(await inPlay()); i++) {
  if (await page.$(".vm-creator")) { await page.fill(".vm-creator input", "Music").catch(() => {}); await h.click("^(Create|Wake in Hearthfen)$"); }
  else (await h.click("^(Continue|Play)$")) || (await h.click("^(New Character|New World|Create)"));
  await page.waitForTimeout(1500);
}
for (let i = 0; i < 6; i++) {
  const p = await V("state");
  const ms = (await V("zoneMobs", p.zone)).filter((m) => m.alive && Math.hypot(m.x - p.x, m.z - p.z) < 40).map((m) => `${m.k}:${m.st}@${Math.hypot(m.x - p.x, m.z - p.z).toFixed(0)}`);
  console.log(p.x.toFixed(0), p.z.toFixed(0), p.zone, ms.join(" "));
  await page.waitForTimeout(4000);
}
await h.browser.close();
