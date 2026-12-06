import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { arg, open, tap } from "./lib/harness.mjs";

const url = arg("url", "http://localhost:5173/");
const out = new URL("../../Docs/screenshots/gp-building/", import.meta.url);
await mkdir(out, { recursive: true });

const part = (kind, i, j, turn = 0) => ({ kind, i, j, turn });
const cabin = [
  part("floor", 1, 6), part("floor", 2, 6), part("floor", 3, 6), part("floor", 1, 7), part("floor", 2, 7),
  part("wall", 1, 6), part("wall", 2, 6), part("wall", 1, 6, 1), part("wall", 3, 6, 1),
  part("roof", 1, 6), part("roof", 2, 6), part("wall", 1, 7, 1), part("doorway", 2, 8),
  part("fence", 3, 7), part("bed", 1, 6, 1), part("bench", 2, 6), part("campfire", 4, 7),
  part("stairs", 2, 7, 2), part("chest", 1, 7, 1),
];
const many = Array.from({ length: 100 }, (_, q) => [part("floor", q % 10, Math.floor(q / 10)), part("wall", q % 10, Math.floor(q / 10))]).flat();

for (const { width, height, touch } of [{ width: 1280, height: 720, touch: false }, { width: 390, height: 844, touch: true }]) {
  const { browser, page, enter, V, settle, errors } = await open({ url, width, height, touch, query: "?bench=1&freeze=1&tier=low&seed=31", seed: 31 });
  page.setDefaultTimeout(45000);
  try {
    console.log(`Starting ${width}×${height}`);
    await enter("Hearthwright");
    console.log("Entered Single Player");
    await V("homesteadReload", cabin);
    console.log("Seeded cabin and materials");
    await V("setHour", 13.5);
    await V("teleport", 12.9, -35.0, "over");
    await V("face", Math.PI, 0.55);
    await V("camDistance", 10);
    const render = async () => {
      await V("arrive");
      await settle(42);
    };
    await render();

    const button = (name) => page.getByRole("button", { name, exact: true });
    if (touch) await page.getByRole("button", { name: /Homestead/ }).tap();
    else await page.keyboard.press("KeyB");
    const panel = page.getByRole("region", { name: "Homestead building" });
    await panel.waitFor();
    const initial = cabin.length;
    const count = (n) => page.waitForFunction((count) => document.querySelector(".vm-builder")?.getAttribute("data-piece-count") === String(count), n);
    const aim = async (x, z) => {
      const spot = await V("homesteadScreen", x, z);
      assert.ok(spot.x > 0 && spot.x < width && spot.y > 0 && spot.y < height, JSON.stringify(spot));
      if (touch) await page.touchscreen.tap(spot.x, spot.y);
      else await page.mouse.move(spot.x, spot.y);
      await V("arrive");
      return spot;
    };
    const ready = (valid) => page.waitForFunction((v) => document.querySelector(".vm-builder")?.getAttribute("data-valid") === String(v), valid);

    await aim(11, -38);
    await ready(false);
    await aim(13, -38);
    await ready(true);
    if (touch) await button("Place piece").tap();
    else await page.keyboard.press("KeyE");
    await count(initial + 1);
    await ready(false);

    if (touch) await button("Salvage mode").tap();
    else await page.keyboard.press("KeyX");
    await aim(13, -38);
    await ready(true);
    if (touch) await button("Remove piece").tap();
    else await page.keyboard.press("KeyE");
    await count(initial);
    if (touch) await button("Fence").tap();
    else await tap(page, "Fence");
    if (touch) await button("Rotate").tap();
    else await page.keyboard.press("KeyR");
    await aim(14.15, -38);
    await ready(true);
    const screen = fileURLToPath(new URL(`${width}x${height}.jpg`, out));
    await page.screenshot({ path: screen, type: "jpeg", quality: 90 });
    if (touch) await button("Place piece").tap();
    else {
      const spot = await aim(14.15, -38);
      await page.mouse.click(spot.x, spot.y);
    }
    await count(initial + 1);

    if (touch) await button("Exit build mode").tap();
    else await page.keyboard.press("Escape");
    await V("teleport", 10.2, -37.1, "over");
    await V("aim", 9, -38);
    await render();
    if (touch) await page.getByRole("button", { name: /Open storage chest/ }).tap({ force: true });
    else await page.keyboard.press("KeyE");
    const chest = page.getByRole("dialog", { name: "Storage chest" });
    await chest.waitFor();
    await tap(page, "Store Wood");
    await button("Take Wood").waitFor();
    await tap(page, "Take Wood");
    await button("Take Wood").waitFor({ state: "detached" });
    await tap(page, "Close chest");
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}×${height}: invalid/valid snap, place, rotate, salvage, chest transfers — ${screen}`);

    if (!touch) {
      const sample = async (pieces) => {
        await V("homesteadReload", pieces);
        await V("teleport", 14, -36, "over");
        await V("face", Math.PI, 0.9);
        await V("camDistance", 9);
        await render();
        const call = await V("attribution");
        return { calls: call.calls, triangles: call.tris, plot: call.byOwner.homestead };
      };
      const empty = await sample([]);
      const full = await sample(many);
      assert.equal(full.plot.calls - empty.plot.calls, 2, "200 placed pieces add two instanced submissions");
      console.log("HEADLESS SwiftShader Low 1280×720, empty vs 200 pieces:", JSON.stringify({ empty, full }));
    }
  } finally {
    await browser.close();
  }
}
