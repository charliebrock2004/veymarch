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

## Other-items artwork — containers, furniture and light props

| Asset/source | Source | Licence | Used in |
| --- | --- | --- | --- |
| KayKit Dungeon Remastered 1.0 (chest, barrel, crate, trunk, table, chair, bed, bottles, candles, torch) | https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 | CC0 1.0 (Kay Lousberg; `LICENSE.txt` in the pack) | `web/src/game/world/item-models.ts`, `props.ts`, `homestead-view.ts` |
| KayKit Medieval Hexagon Pack 1.0 (sack, bucket) | https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0 | CC0 1.0 (Kay Lousberg; `LICENSE.txt` in the pack) | `props.ts` |
| KayKit Halloween Bits 1.0 (bench, lantern post) | https://github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0 | CC0 1.0 (Kay Lousberg; `LICENSE.txt` in the pack) | `props.ts`, `homestead-view.ts` |

The three packs were cloned from GitHub on 2026-12-07 and each pack's licence file was read before use.
`tools/item-models/build.mjs` rebuilds the models: it flattens each source, bakes its palette atlas into
vertex colours, removes the texture, and scales or composes the parts to game metres. Geometry is unchanged
apart from scale, composition and the table-stretch noted per row in the asset register. No Quaternius,
Avramania, purchased or generated assets are used. No purchases or subscriptions.

### Other-items artwork, 3dassets.dev pieces

| Asset/source | Source | Licence | Used in |
| --- | --- | --- | --- |
| 3dassets.dev "Swords, Shields and Melee Arms": Weapon Chest, Wall Sword Rack | https://3dassets.dev/packs/swords-shields-and-melee-arms (via branch `assets/free-packs`, `vendor-assets/3dassets/`) | CC0 1.0 | `props.ts` smithy, `homestead-view.ts` strongbox |

These two models are **AI-generated** (the pack manifest marks all 57 pieces `aiGenerated=true`); the pack is free and CC0 1.0, and no generation was paid for or run by this project. The racks carry no weapons. Only these two files from the pack are shipped.
