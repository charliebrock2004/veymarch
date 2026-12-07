# Third-party notices

## Batch 8 Phase 1

`web/src/game/engine/procedural-locomotion.ts` adapts the phase/cadence concept
from [three-procedural-locomotion](https://github.com/PabloMesquida/three-procedural-locomotion),
v0.11.1, MIT, Copyright 2026 Pablo Mesquida. The repository LICENSE was checked
before use. Only the small gait phase adapter is included; no package install or
runtime dependency is added.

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
