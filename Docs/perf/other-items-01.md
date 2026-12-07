# other-items-01: item artwork, Low tier counters

**Evidence label: HEADLESS** (Chrome with SwiftShader). Counts only; none of this is a frame rate.
Setup: Low tier, 960x540, fixed seed 7, hour 11, production build, before = `dfd434e`, after = this branch.
Source: `__veyr.perf()` after settling each view (`renderer.info.render` plus memory). Screenshots sit beside this file as `before-*.png` / `after-*.png`.

| View (overworld, local x,z of camera) | Calls before | Calls after | Triangles before | Triangles after | Geometries | Textures | Programs before | Programs after |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| crates-barrels-sack (-3.8, -14.6) | 267 | 267 | 344,159 | 346,983 | 278 / 278 | 86 / 86 | 41 | 59 |
| barrel-water (-4.6, -8.4) | 184 | 184 | 273,631 | 276,499 | 284 / 284 | 86 / 86 | 41 | 59 |
| workbench (11.0, 12.8) | 265 | 265 | 362,296 | 365,076 | 299 / 299 | 91 / 91 | 41 | 59 |
| bench (-3.2, 3.0) | 270 | 269 | 368,064 | 370,816 | 299 / 299 | 91 / 91 | 41 | 59 |
| market-crates (14.2, -0.2) | 203 | 203 | 313,538 | 316,406 | 299 / 299 | 91 / 91 | 41 | 59 |

Reading:
- Draw calls, geometries and textures are unchanged: the models join the existing "flat" batch.
- Triangles rise by about 2.8k per view (+0.8 %): the KayKit shapes carry more faces than the boxes and cylinders they replace.
- **Programs rise from 41 to 59 in every view, including views that show none of the new models.** The cause was not investigated here. The runs of the two builds were made on the same day with the same harness, so it is a real difference between the builds, but I have not shown it comes from this change rather than from the earlier first-run numbers (an earlier before-run reported 63 and an after-run 59). Treat Low as "not clearly worse on calls, geometries, textures; slightly more triangles; program count unexplained" until a device or GPU run confirms.
- No texture was added: every model is untextured with vertex colours.

Limits of the evidence: the camera spots were fixed by hand and in the workbench and sack views foliage and walls block the subject (the black spikes appear in the baseline too). The market-crates and barrel views show the change.
The homestead pieces (chest, bedroll, bench, barrel, strongbox, table, chair, torch and lantern posts, alchemy table) have no in-game screenshot: there was no test hook to place them. They are shown, with the other models, in `contact-sheet.png`, and every model was checked for finite vertices.
