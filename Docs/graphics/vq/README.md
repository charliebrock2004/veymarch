# VQ scenes (GX-A01)

The fixed visual-quality cameras, the script that captures them, and the stored baselines that later graphics work is compared against. The gate itself is in `../GRAPHICS_PERFORMANCE_AND_QUALITY_TIERS.md` §6.

| What | Where |
| --- | --- |
| The 34 cameras (27 regional, 4 bosses, 3 characters) plus 2 extra dusk/night cameras | `web/scripts/vq/vq-scenes.json` |
| Capture, contact sheet, before/after | `web/scripts/vq/vq.mjs` (`lib.mjs`, `pw-shim.mjs`) |
| Tests | `web/scripts/vq/vq.test.mjs` |
| Stored baselines | `baseline/<tier>-<width>x<height>-<device>/` |

## Status

**Done, HEADLESS only:** all 34 scenes (41 images with boss and character frames and the 2 extras) captured at Low on a software renderer from current `main`: `baseline/low-1280x720-headless/`.

**Outstanding (needs hardware this session did not have):**

- Desktop High on a real GPU, 1920×1080. Not captured.
- Reference phone, Low and Medium. Not captured.

Until those exist the VQ gate cannot approve anything: a HEADLESS image shows layout and shading on a software renderer and is never the approval image (§6.3) and never performance evidence.

## Running it

From `web/`, with a production build being served (`npm run build && npx vite preview --host 127.0.0.1 --port 4173`):

```sh
# HEADLESS, Low (what the stored baseline is). About 25 minutes on a software renderer.
node scripts/vq/vq.mjs capture --quality low --baseline

# Desktop with a real GPU, High, 1920x1080. --device is required and is written on every sheet.
VQ_HEADED=1 node scripts/vq/vq.mjs capture --gpu --quality high --w 1920 --h 1080 --device "RTX 3060, Windows 11, Chrome 131" --baseline
#   VQ_CHROME=/path/to/chrome uses an installed Chrome instead of Playwright's Chromium.

# Phone: plug it in, open the game in Chrome on the phone, set the tier in the game's settings, then
adb forward tcp:9222 localabstract:chrome_devtools_remote
node scripts/vq/vq.mjs capture --cdp http://127.0.0.1:9222 --quality low --device "Pixel 6a, Android 15, Chrome 131" --url http://<this machine>:4173/ --baseline

# After a graphics change: capture again (no --baseline), then compare with the stored baseline of the same tier, size and device
node scripts/vq/vq.mjs capture --quality low --out vq-out/after
node scripts/vq/vq.mjs compare --after vq-out/after          # writes vq-out/after/compare/{compare.md, pairs-sheet.jpg, pairs/*.jpg}

node scripts/vq/vq.mjs check                                  # validate vq-scenes.json
node --test scripts/vq/vq.test.mjs
```

The script decides HEADLESS or REAL DEVICE from the WebGL renderer string, not from a flag: SwiftShader or llvmpipe is always labelled HEADLESS, and a real GPU is refused without `--device`. The `--gpu`, `--cdp`, `VQ_HEADED` and `VQ_CHROME` paths have **not been run** (no GPU or phone here); expect to fix small things on first use.

`compare.md` has one row per scene with a difference number, the before/after draw calls and triangles, and empty *Owner mark* and *Note* columns for the better/same/worse sign-off. The numbers only point at what moved.

## What each capture holds fixed

- **Camera:** zone, position, yaw and pitch from `vq-scenes.json`. The script puts the player back if anything moves it.
- **Time:** the scene's hour is re-applied before every frame. `__veyr.setHour` alone does not hold: the clock runs on and the 5-second heartbeat pulls the hour back to the server clock.
- **Settling:** the image is taken once sun, sky light, exposure, fog and the loaded geometry/texture counts are unchanged over three readings six frames apart. A scene that never settles within `--settle-max` seconds is still captured and marked NOT SETTLED on the sheet and in the manifest, with the reason.
- **Seed:** the gameplay seed (`__veyr.seed`) and a seeded `Math.random` are restarted at each scene.
- **HUD:** hidden (`--hud` keeps it).
- **Manifest:** `manifest.json` records the renderer string, tier, viewport, commit, a hash of `vq-scenes.json`, and per image the position reached, lighting values, draw calls, triangles and mean luminance.

## Known limits

- **Weather is not controllable.** The game has no weather state, only each zone's built-in air (rain over the Keep, ash on the Waste, Mire murk). Every scene has `weather: "zone"`. When a later task adds `__veyr.setWeather`, the script calls it with the scene's value; until then no other value can be applied.
- **No close-up camera.** The character close-ups are the gameplay camera (5.6 m behind the player) cropped, so they are low resolution: about 510×580 px for the player and 320×400 px for Tanic at 1280×720. A real close camera needs a dev hook in `Game.ts`, which this task did not add.
- **Tanic is not pinned.** He walks a route the seed does not fix, so his camera is placed relative to wherever he stops. The background of `VQ-char-2` can differ between runs; judge the character, not the backdrop.
- **Not pixel-identical between runs.** Animation phase (grass, idle poses, particles, wandering villagers and mobs) depends on wall-clock time. Two captures of unchanged code differ by a small amount; see the repeatability figures below before reading meaning into a small difference number.
- **Boss frames are timed in game seconds** after the intro starts and after it ends, with god mode on. The boss's own moves after the intro use the seeded rng, but frame timing on a slow machine can still shift the pose.
- **Cameras marked "GX-A01-defined"** in `vq-scenes.json` are the ones the docs left to this task (the third camera of most regions). Their `note` says how each was chosen. Changing any camera invalidates the baselines: add a new id instead.

## Repeatability (HEADLESS, measured)

Three full Low captures of unchanged game rendering code were compared in pairs with `vq.mjs compare` (mean absolute difference per colour channel, 0–255). The last pair is the stored baseline against the run before it:

| Images compared | Median difference | At or under 5 | Worst |
| --- | --- | --- | --- |
| 41 | 2.7 | 31 | `VQ-char-2`, 46.9 |

- A difference under about 8 on an unchanged camera is animation noise, not a change.
- **`VQ-char-2` (Tanic) is not repeatable.** He stops at different points of his route, so the backdrop and his pose change (46.9 between two runs). Compare it by eye only.
- **`VQ-boss-cookie-intro` is not repeatable.** The game's intro camera sits against Cookie's head, so the frame is filled by an animated model at point-blank range: 53.5 in one pair of runs, 6.6 in another. Compare it by eye only. The framing itself is a fault of the current intro camera, recorded here and not fixed (this task may not change `Game.ts`).
- Other outliers: `VQ-citadel-2` 9.1, `VQ-over-3` 6.3, `VQ-kingdom-2` 6.1.

## Open faults found by the baseline

- **Night does not read as night.** `VQ-x-night` (22:30) measures 51% of the brightness of the same camera at noon, and dusk 49%; the script's rule is under 35%. The hour is held and the lighting had settled, so this is the game's lighting at Low, not a capture error. `manifest.json` records it as `nightCheck.nightReadsAsNight: false`. The card says "visibly night after settle or a bug is filed": this is that bug, for the lighting tasks.
- **Cookie's intro camera clips into the boss** (above).

## Safeguards in the script

- **`--baseline` is all or nothing.** It refuses `--scenes`, captures into `<baseline>.incoming`, and replaces the stored baseline only when every image succeeded. A failed run stays in `.incoming` and the old baseline is untouched.
- **A lowered tier fails the image.** The game drops Medium/High by itself when the frame rate stays under 24. The script checks the tier before every image and fails the image if it changed, so a Low image is never filed as Medium or High.
- **`--cdp` uses a separate browser context**, so the capture does not play on a character saved in the attached browser. A browser that cannot make one (Chrome on Android may not) is refused unless `--profile-ok` is passed, which means "this profile holds no save worth keeping": the run teleports the character and records discoveries. Not run on a device.
