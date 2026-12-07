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

## Graphics Batch 7 — living weather

| Source | Source URL | Licence | Use in Veyrmarch |
| --- | --- | --- | --- |
| CK42BB procedural weather | https://github.com/CK42BB/procedural-weather-threejs | MIT (LICENSE verified 2026-12-07) | Weather state/profile transition vocabulary and biome-driven weather tuning; no source files copied. |
| MengTo `threejs-weather` skill | https://github.com/MengTo/Skills/tree/main/threejs-weather | MIT (repository LICENSE verified 2026-12-07) | Camera-anchored precipitation, fixed draw budgets, storm-as-rain and lightning presentation guidance. |
| SunCalc | https://github.com/mourner/suncalc | BSD-2-Clause (LICENSE verified 2026-12-07) | Seasonal solar/day-length reference; Veyrmarch uses a dependency-free equivalent hook in `web/src/game/engine/seasons.ts`, not SunCalc code. |
