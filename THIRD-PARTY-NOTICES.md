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

## Graphics Batch 2 — kiln + loom

| Source | Licence | Use | Attribution / verification |
| --- | --- | --- | --- |
| [uilianks/kiln](https://github.com/uilianks/kiln) | MIT | Build-time low-poly/voxel GLB exporter | Root `LICENSE` verified 2026-12-07; original Veyrmarch prop definitions and generated GLBs in `web/scripts/kiln-props/` and `web/public/models/kiln_*.glb`. |
| [uilianks/loom](https://github.com/uilianks/loom) | MIT | Build-time seamless PBR map generator | Root `LICENSE` verified 2026-12-07; original Veyrmarch material definitions in `web/scripts/loom-materials/`, with generated maps applied to the shared factory materials by `web/src/game/engine/loom-materials.ts`. |

The MIT notices are preserved in the upstream repositories; project rights evidence is recorded in
`Docs/art/RIGHTS_UILIANKS_KILN_LOOM.md`.
