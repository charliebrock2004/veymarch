// Local dev-server evidence for the crafting expansion: recipes stay hidden until their materials are held,
// a Smelting Furnace and the new pieces are built on the homestead, and bronze is smelted from copper, tin and coal.
//   node scripts/smelting.mjs [--url http://127.0.0.1:5173/] [--out dir]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { arg, open, tap } from "./lib/harness.mjs";

const out = arg("out", "scripts/mp/.build/GP-smelting");
mkdirSync(out, { recursive: true });
const url = arg("url", "http://127.0.0.1:5173/");
const { browser, page, V, settle, enter, errors } = await open({ url, width: 960, height: 540, query: "?bench=1&freeze=1&tier=low&seed=37", seed: 37 });
page.setDefaultTimeout(45000);
const shot = (name) => page.screenshot({ path: join(out, name + ".png"), timeout: 120000 });
const row = (name) => page.locator(".vm-craft").filter({ has: page.getByText(name, { exact: true }) });
const openCraft = async () => {
  await page.getByRole("button", { name: "Bag", exact: true }).evaluate((element) => element.click(), undefined, { timeout: 30000 });
  await page.locator(".vm-tabs").getByRole("button", { name: /^Craft/ }).evaluate((element) => element.click(), undefined, { timeout: 30000 });
  await page.locator(".vm-crafts").waitFor();
};
const render = async () => { await V("arrive"); await settle(42); };
try {
  await enter("Smelter");
  await V("setHour", 13.5);
  await V("teleport", 14, -31, "over");
  await V("face", Math.PI, 0.55);
  await V("camDistance", 12);
  await render();
  await V("homesteadTestFund", [["mat_wood", 20], ["mat_stone", 30], ["mat_coal", 8], ["mat_iron", 6], ["mat_fibre", 4], ["mat_copper", 4]]);

  await openCraft();
  assert.equal(await row("Bronze Bar").count(), 0, "bronze stays hidden without tin");
  const hidden = await page.locator(".vm-recipes-hidden").innerText();
  assert.match(hidden, /\d+ recipes still to discover/);
  await shot("01-bronze-hidden");
  await tap(page, "Close");

  await V("homesteadTestFund", [["mat_tin", 2]]);
  await page.getByText("New recipe", { exact: false }).first().waitFor({ timeout: 30000 });
  await openCraft();
  await row("Bronze Bar").waitFor();
  assert.match(await row("Bronze Bar").innerText(), /Requires Smelting Furnace · Tier 1/);
  await shot("02-bronze-discovered");
  console.log("ok   Bronze Bar appears once copper, tin and coal have all been held, and asks for a furnace");
  await tap(page, "Close");

  await V("teleport", 13, -35, "over");
  await V("face", Math.PI, 0.55);
  await render();
  await page.keyboard.press("KeyB");
  await page.getByRole("region", { name: "Homestead building" }).waitFor();
  let placed = 0;
  const place = async (name, x, z, turns = 0) => {
    await tap(page, name);
    for (let i = 0; i < turns; i++) await tap(page, "Rotate");
    const point = await V("homesteadScreen", x, z);
    await page.mouse.move(point.x, point.y);
    await V("arrive");
    await page.waitForFunction(() => document.querySelector(".vm-builder")?.getAttribute("data-valid") === "true");
    await tap(page, "Place piece");
    placed++;
    console.log("placed", name);
    await page.waitForFunction((n) => document.querySelector(".vm-builder")?.getAttribute("data-piece-count") === String(n), placed);
  };
  await place("Smelting Furnace", 13, -38);
  await place("Stone wall", 9, -39);
  await place("Shuttered window", 11, -39);
  await place("Standing torch", 15, -38);
  await place("Table", 17, -40);
  await place("Iron strongbox", 15, -36);
  await place("Lantern post", 19, -36);
  await place("Banner", 19, -38);
  await tap(page, "Exit build mode");
  console.log("ok   furnace, stone wall, window, torch, table, strongbox, lantern and banner placed");
  await render();
  await shot("03-homestead-built");

  await V("teleport", 13, -36.1, "over");
  await V("aim", 13, -38);
  await render();
  assert.equal(await V("soloPlace"), true);
  await openCraft();
  const smelt = row("Bronze Bar").getByRole("button", { name: "Craft" });
  assert.equal(await smelt.isEnabled(), true);
  await smelt.evaluate((element) => element.click());
  await page.waitForFunction(() => window.__veyr?.state().items.includes("mat_bronze_bar:2"), null, { timeout: 120000 });
  await row("Bronze Pick").waitFor();
  await shot("04-bronze-smelted");
  console.log("ok   two Bronze Bars smelted at the furnace, and the bronze recipes are now discovered");
  await tap(page, "Close");
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(await page.locator("body").innerText({ timeout: 10000 }).then((text) => text.slice(0, 900)).catch(() => ""), errors);
  await shot("fail").catch(() => {});
  throw error;
} finally {
  await browser.close();
}
