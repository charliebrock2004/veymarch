# Third-party notices

This file records the external sources used by Graphics Batch 1, following the
reuse-plan format. The repository's existing dependency and asset inventory is
kept in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Graphics Batch 1

| Asset/source | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| three.js `Sky` addon | https://github.com/mrdoob/three.js/blob/r186/examples/jsm/objects/Sky.js | MIT | Included in existing `three` dependency |
| `web/src/game/assets/toposcope_sunset_1k.hdr` | https://polyhaven.com/a/toposcope_sunset | CC0 1.0 | Yes |

The Poly Haven HDRI was downloaded from its 1K HDR endpoint on 2026-12-07;
SHA-256: `9cd21b7c45380368a87fe6a0251461faae5dd94a81b9d570762a74972d553f12`.

## Graphics Batch 3 — nature asset upgrade 1

| Asset/source | Source | Licence | Used in |
| --- | --- | --- | --- |
| Gobkit Nature Kit tree, rock and grass GLBs | https://gobkit.com/freebies | CC0 1.0 | `web/src/game/world/nature.ts`, overworld foliage/rock/grass batches |
| Poly Haven Bark Brown 01 | https://polyhaven.com/a/bark_brown_01 | CC0 1.0 | bark PBR slots in `engine/materials.ts` |
| Poly Haven Leafy Grass | https://polyhaven.com/a/leafy_grass | CC0 1.0 | leaf/canopy PBR slots in `engine/materials.ts` |
| Poly Haven Rock Ground | https://polyhaven.com/a/rock_ground | CC0 1.0 | rock PBR slots in `engine/materials.ts` |
| Poly Haven Grass Ground | https://polyhaven.com/a/grass_ground | CC0 1.0 | grass PBR slots in `engine/materials.ts` |
| Poly Haven Brown Mud | https://polyhaven.com/a/brown_mud | CC0 1.0 | dirt PBR source maps registered for terrain use |

All files were downloaded on 2026-12-07 at 1K resolution. Gobkit's embedded PNGs
were removed from the GLBs and the existing vertex/material tint path is retained;
the model geometry and source licence are unchanged. No purchases or subscriptions
were used.
