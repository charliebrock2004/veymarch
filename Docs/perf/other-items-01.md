# other-items-01: item artwork, Low tier counters

**Evidence label: HEADLESS** (Chrome with SwiftShader). Counts only; none of this is a frame rate.
Setup: Low tier, 960x540, fixed seed 7, hour 11, production build, before = `dfd434e`, after = this branch.
Source: `__veyr.perf()` after settling each view (`renderer.info.render` plus memory). Screenshots sit beside this file as `before-*.png` / `after-*.png`.

| View (overworld, local x,z of camera) | Calls before | Calls after | Triangles before | Triangles after | Geometries before / after | Textures before / after | Programs before / after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| crates-barrels-sack (-3.8, -14.6) | 267 | 267 | 344,159 | 348,647 | 278 / 278 | 86 / 90 | 59 / 41 |
| barrel-water (-4.6, -8.4) | 184 | 184 | 273,631 | 278,119 | 284 / 284 | 86 / 90 | 59 / 41 |
| workbench (11.0, 12.8) | 266 | 266 | 362,288 | 366,820 | 299 / 299 | 91 / 95 | 59 / 41 |
| bench (-3.2, 3.0) | 269 | 269 | 367,992 | 372,524 | 299 / 299 | 91 / 95 | 59 / 41 |
| market-crates (14.2, -0.2) | 203 | 203 | 313,538 | 318,026 | 299 / 299 | 91 / 95 | 59 / 41 |

Latest run (all 17 models in place, the re-measure this file was waiting for). Earlier runs of the same views gave different program and texture counts on the same code (see below).

Reading:
- Draw calls and geometries are unchanged: the models join the existing "flat" batch.
- Textures are up by 4 in every view in this run (86→90, 91→95). No new model contains an image or texture (checked in the GLB JSON), so this is not caused by the item files. The same 86/91 counts matched in an earlier run of this branch, so the difference is not stable and I have not pinned its source.
- Triangles rise by about 4.5k per view (+1.3 %): the KayKit shapes carry more faces than the boxes and cylinders they replace.
- **Shader-program counts are not a stable signal.** The same code gave 41 and 59 in different runs, and in the latest run the base is the one at 59 and this branch at 41, the reverse of the earlier run. The program count depends on run order and shader compile caching in this harness, so it is not evidence that the item models add programs. Do not read it as a regression.
- Net: on Low, draw calls and geometries are unchanged, triangles rise about 1.3 %, texture counts moved by 4 with no matching cause in the item files, and program counts are noise here. A GPU or device run is needed before Low is called "not worse".
- No texture was added: every model is untextured with vertex colours.

Limits of the evidence: the camera spots were fixed by hand and in the workbench and sack views foliage and walls block the subject (the black spikes appear in the baseline too). The market-crates and barrel views show the change.
The two later models (weapon chest, smithy sword rack) are in the build and the contact sheet (`contact-sheet-2.png`) but have no in-game shot; the rack is set against the smithy's back wall and not yet checked in place.
The homestead pieces (chest, bedroll, bench, barrel, strongbox, table, chair, torch and lantern posts, alchemy table) have no in-game screenshot: there was no test hook to place them. They are shown, with the other models, in `contact-sheet.png`, and every model was checked for finite vertices.
