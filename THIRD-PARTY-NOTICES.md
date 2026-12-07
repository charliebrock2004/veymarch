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

## Asset Upgrade 2

| Asset/source | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| patch.gg Fire (`web/src/game/vendor/patch-fire/index.js`, `shader.js`) | https://patch.gg/patch/fire / https://git.patch.gg/patch/fire | MIT, Patch © 2026 | Vendored shader source; no external files |
| patch.gg Elements / Ultra Elements visual bridge | https://patch.gg/patch/elements / https://github.com/Humpalumps/ultra-elements | MIT, Humpalumps © 2026; Patch adapter MIT | In-house pooled bridge uses existing Fireball/Aegis cues; upstream LICENSE retained at `web/src/game/vendor/patch-elements/LICENSE` |

## Graphics Batch 4 — companion animals

| Source | Source URL | Licence | Commit pin | Where used |
| --- | --- | --- | --- | --- |
| threejs-procedural-animals | https://github.com/majidmanzarpour/threejs-procedural-animals | MIT (verified from the repository `LICENSE`) | `c95ae49` | `web/src/game/play/procedural-animals.ts` adapter boundary; intended dog companion and wolf/deer/horse wildlife source |

The required first-use install was attempted with `github:majidmanzarpour/threejs-procedural-animals#c95ae49`. It is blocked in this sandbox because GitHub DNS cannot resolve. The checked-in adapter therefore uses the existing in-repo procedural quad stand-ins and preserves the package API (`createAnimal`, `follow`, `play`) for later vendoring. No package or unverified asset is shipped.
