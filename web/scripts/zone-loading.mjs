// U-05: hold real lazy chunk requests so loading can be tested without adding delays to the game.
// node scripts/zone-loading.mjs [--url http://127.0.0.1:4173/] [--out dir]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { arg, open, OX } from "./lib/harness.mjs";

const out = arg("out", "");
if (out) mkdirSync(out, { recursive: true });
const h = await open({ url: arg("url", "http://127.0.0.1:4173/"), width: 1280, height: 720, serviceWorkers: "block" });
const { page, V } = h;
const loading = page.locator(".vm-loading");
const timeout = 120_000;

async function gate(pattern) {
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route(pattern, async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

try {
  const releaseBoot = await gate(/\/assets\/Game-[\w-]+\.js$/);
  // Don't wait for JS requests we're deliberately withholding.
  const entering = h.enter("Loading");
  entering.catch(() => {});
  await loading.filter({ hasText: "Hearthfen & the Giant Forest" }).waitFor({ timeout });
  assert.equal(await loading.locator(".vm-loading-lore").textContent(), "A clearing, not a town");
  assert.equal(await loading.getByRole("progressbar").getAttribute("value"), "0");
  assert.equal(await loading.evaluate((screen) => getComputedStyle(screen).pointerEvents), "auto");
  releaseBoot();
  await page.locator(".vm-title").waitFor({ timeout });
  assert.equal(await loading.count(), 0, "startup loader must not cover the ready title");
  console.log("ok   boot: Hearthfen lore and determinate progress, removed at title");
  // The overlay is DOM-only. Keep the real simulation and loads, but avoid spending
  // most of the test time drawing the covered WebGL scene on SwiftShader.
  await V("renderMin", 40);
  await entering;

  await V("god", true);
  // Complete the cold open, which can otherwise move the player as we approach the portal.
  await V("teleport", 0, 40, "over");
  await page.waitForFunction(() => document.querySelector(".vm-banner")?.textContent?.includes("THE MARCH MARKS YOU"), null, { timeout });
  assert.equal(await V("loadZone", "kingdom"), true);
  const releaseHunt = await gate(/\/assets\/hunt-[\w-]+\.js$/);
  await V("teleport", OX.kingdom + 62, 161, "kingdom");
  await loading.filter({ hasText: "The King's Hunting Grounds" }).waitFor({ timeout });
  assert.equal(await loading.locator(".vm-loading-lore").textContent(), "Blackwood. The hounds ran here once.");
  assert.equal(await loading.getByRole("progressbar").getAttribute("value"), null);
  assert.equal((await V("state")).zone, "kingdom");
  assert.equal(await loading.locator("svg").count(), 1);
  console.log("ok   first road entry: Blackwood art, approved lore and indeterminate progress while the zone is pending");
  for (const name of ["Dodge", "Block"]) {
    const reachable = await page.getByRole("button", { name, exact: true }).evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
    assert(reachable, `${name} must receive pointer input while travel is pending`);
  }
  console.log("ok   pending travel: Dodge and Block can receive pointer input");

  for (const [width, height] of [[1280, 720], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const fits = await loading.evaluate((screen) => {
      const copy = screen.querySelector(".vm-loading-copy").getBoundingClientRect();
      const meter = screen.querySelector("progress").getBoundingClientRect();
      const within = (r) => r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight;
      return within(copy) && within(meter) && screen.scrollHeight === screen.clientHeight;
    });
    assert(fits, `loading copy and progress must fit ${width}×${height}`);
    if (out) await page.screenshot({ path: join(out, `zone-loading-${width}x${height}.png`), timeout });
    console.log(`ok   ${width}×${height}: loading copy and progress fit viewport`);
  }
  await page.setViewportSize({ width: 1280, height: 720 });

  // Subscribe to the actual in-flight build while the chunk is still blocked; neither release
  // nor starting the portal fade counts as ready. Check the first frame after readiness.
  await page.evaluate(() => {
    window.__loadingAtReady = window.__veyr.loadZone("hunt").then((ok) => new Promise((resolve) =>
      requestAnimationFrame(() => resolve({ ok, loading: !!document.querySelector(".vm-loading") }))));
  });
  releaseHunt();
  assert.deepEqual(await page.evaluate(() => window.__loadingAtReady), { ok: true, loading: false });
  await page.waitForFunction(() => window.__veyr.state().zone === "hunt", null, { timeout });
  console.log("ok   no hold: overlay is gone at the first frame after the zone is ready; travel completes");

  await page.evaluate(() => {
    window.__cachedLoaderShown = false;
    new MutationObserver((records) => {
      for (const { addedNodes } of records) {
        if ([...addedNodes].some((n) => n instanceof Element && n.matches(".vm-loading"))) window.__cachedLoaderShown = true;
      }
    }).observe(document.querySelector(".vm-root"), { childList: true });
  });
  await V("teleport", OX.hunt, -145, "hunt");
  await page.waitForFunction(() => window.__veyr.state().zone === "kingdom", null, { timeout });
  await V("teleport", OX.kingdom + 62, 161, "kingdom");
  await page.waitForFunction(() => window.__veyr.state().zone === "hunt", null, { timeout });
  assert.equal(await page.evaluate(() => window.__cachedLoaderShown), false);
  console.log("ok   loaded zones: return and re-entry never mount the overlay");
} catch (error) {
  console.error("Browser errors:", h.errors);
  throw error;
} finally {
  await h.browser.close();
}
