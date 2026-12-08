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
| threejs-procedural-animals | https://github.com/majidmanzarpour/threejs-procedural-animals | MIT (verified from vendored `web/src/game/vendor/procedural-animals/LICENSE`) | `c95ae49` | Vendored under `web/src/game/vendor/procedural-animals/`; adapter at `web/src/game/play/procedural-animals.ts` |

The library is shipped from the vendored source at commit `c95ae49`. The game uses medium quality for the dog companion and crowd quality for wildlife; the high tier is not used.

## Artwork handover — mobs (Gobkit)

| Source | Source URL | Licence | Where used |
| --- | --- | --- | --- |
| Gobkit free character / creature packs (BoarHelmSpearman, OrcShieldBearer, WerewolfCaptain, WolfQueen, Bloodiron Knight, Sheet Ghost, Stitched Brute, Tomb Mummy, Minion) | https://gobkit.com/freebies | CC0-1.0 (public-domain dedication; no attribution required, credited here anyway) | `web/public/models/shared_mob_*_a.glb`, drawn by `web/src/game/play/gobkit.ts` / `play/mobs.ts`. Exact per-model pack not recorded; originals under `Docs/art/handover/mobs/`. Rebuilt by `web/scripts/build-mob-models.mjs` (renamed, colour atlas PNG → KTX2) |
