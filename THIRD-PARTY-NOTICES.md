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

## Graphics Asset Upgrade 3

| Asset/source | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| Covered Market Stall (Fantasy MMO City And Townsfolk) | https://3dassets.dev/assets/fantasy-mmo-city-and-townsfolk-market-stall-5d9f093b | CC0 1.0 Universal | Optional CDN fallback in `web/src/game/world/village-kit.ts`; local GLB not shipped because the sandbox egress proxy blocked `https://cdn.3dassets.dev/assets/32750/v1/model.glb` on 2026-12-07 |

The source page verifies CC0 1.0 Universal, 2,428 triangles, metre units, a ground-level pivot,
and the direct three.js-ready GLB URL. The source binary could not be fetched in this session;
the existing code-built stall remains as the offline fallback and no unverified asset was copied.
