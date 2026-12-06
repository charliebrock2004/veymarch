// HEADLESS evidence; use Vite dev (test-only material funding and construction hooks).
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { arg, open, tap } from "./lib/harness.mjs";

const out = arg("out", process.env.HOME + "/homestead-forge-shots");
mkdirSync(out, { recursive: true });
const url = arg("url", "http://127.0.0.1:5173/");
const { browser, page, V, view, errors } = await open({ url, width: 960, height: 540 });
const shot = (name) => page.screenshot({ path: join(out, name + ".png"), timeout: 120000 });
const blade = page.locator(".vm-craft").filter({ hasText: "Hearthforged Blade" });
const openCraft = async () => {
  await page.getByRole("button", { name: "Bag", exact: true }).evaluate((element) => element.click(), undefined, { timeout: 30000 });
  await page.locator(".vm-tabs").getByRole("button", { name: /^Craft/ }).evaluate((element) => element.click(), undefined, { timeout: 30000 });
  await blade.scrollIntoViewIfNeeded({ timeout: 30000 });
};
try {
  console.log("HEADLESS: entering solo");
  await page.goto(url);
  const press = (name) => page.getByRole("button", { name }).evaluate((element) => element.click(), undefined, { timeout: 90000 });
  await press(/^Single Player/);
  await press(/^New Character$/);
  await page.locator(".vm-creator input").fill("Forge Check", { timeout: 90000 });
  await press(/^(Create|Wake in Hearthfen)$/);
  await press(/^Continue$/);
  await press(/^New World$/);
  await press(/^Create$/);
  await page.waitForFunction(() => window.__veyr?.state().mode === "play", null, { timeout: 120000 });
  await V("renderMin", 8);
  console.log("HEADLESS: arrived in solo; preparing homestead");
  await view("over", 8, -52, 0, 11);
  assert.equal(await V("soloPlace"), true);
  await V("homesteadTest", { type: "fund", materials: [["mat_wood", 6], ["mat_stone", 8], ["mat_copper", 7], ["mat_iron", 1], ["mat_coal", 3]] });
  await openCraft();
  assert.equal(await blade.getByRole("button", { name: "Craft" }).isDisabled(), true);
  await shot("01-forge-required");
  console.log("HEADLESS: confirmed forge lock");
  await tap(page, "Close");

  const forge = { kind: "base_forge", i: 0, j: 0, turn: 0 };
  const chest = { kind: "chest", i: 1, j: 0, turn: 0 };
  const placed = await V("homesteadTest", { type: "place", piece: forge });
  assert.ok(placed.pieces.some((p) => p.kind === forge.kind));
  await V("homesteadTest", { type: "place", piece: chest });
  let plot;
  for (let n = 0; n < 4; n++) plot = await V("homesteadTest", { type: "deposit", key: "prop:1:0", id: "mat_copper" });
  assert.deepEqual(plot.chests["prop:1:0"], [{ id: "mat_copper", n: 4 }]);
  console.log("HEADLESS: forge and chest placed; copper stocked");
  await openCraft();
  const button = blade.getByRole("button", { name: "Craft" });
  assert.equal(await button.isEnabled(), true);
  await shot("02-forge-craft-ready");
  await button.evaluate((element) => element.click());
  await page.waitForFunction(() => window.__veyr.state().items.includes("wpn_home_forged_blade:1"), null, { timeout: 120000 });
  await shot("03-hearthforged-blade-crafted");
  assert.deepEqual(errors, []);
  console.log("HEADLESS SwiftShader: forge required → forge built → chest ingredients enabled craft → Hearthforged Blade crafted");
} catch (error) {
  console.error(await page.locator("body").innerText({ timeout: 10000 }).then((text) => text.slice(0, 900)).catch(() => ""), errors);
  throw error;
} finally {
  await browser.close();
}
