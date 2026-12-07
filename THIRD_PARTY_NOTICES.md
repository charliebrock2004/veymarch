# Third-party notices

Every file shipped under `web/public` is listed in `Docs/art/ASSET_REGISTER.csv`; CI fails when one is not (`web/scripts/check-assets.mjs`). The register also records, per file, whether there is a confirmed right to deliver it in a browser game (`web_delivery_ok`); CI fails for any file without one, except the files listed in `Docs/art/ASSET_GATE_EXCEPTIONS.json`, which predate the rule. The rules are in `Docs/art/ASSET_GATE.md`.

## Art and models

| Asset | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| `web/public/models/adv_*.glb`, `skeleton_*.glb` | KayKit Adventurers and Skeletons, Kay Lousberg | CC0 1.0 | Yes |
| `web/public/textures/shared_atlas_*.ktx2` | The colour atlases of the KayKit models above, re-encoded as KTX2 by `web/scripts/build-textures.mjs` | CC0 1.0 | Yes |
| `web/src/game/vendor/procedural-animals/` (the wolf, dog, deer and horse in the game, and the hero's steed) | Procedural Animals, Majid Manzarpour and contributors, https://github.com/majidmanzarpour/threejs-procedural-animals @ c95ae49 (copied from the `assets/free-packs` branch, `vendor-assets/procedural-animals/`). Generated at run time: no model or texture files. Modified: species list trimmed, one `mob` quality tier added; see `web/src/game/vendor/procedural-animals/MODIFICATIONS.md` | MIT | Yes (code, with its licence in the vendor folder) |
| `web/public/audio/music/*` | Project owner, generated with ElevenLabs | ElevenLabs Music Terms, Starter plan: commercial use except film, TV, radio and Studio Games | Confirmed on the owner's receipt and statement: `Docs/audio/RIGHTS_ELEVENLABS.md` |
| `web/public/art/*.webp`, `web/public/icon*` | Not recorded in the repository | Provenance: ask owner | **Not confirmed.** Listed exception, waiting for owner decision D26 |

## Fonts (bundled into the build from npm)

| Font | Package | Licence |
| --- | --- | --- |
| Cinzel | `@fontsource/cinzel` | SIL Open Font License 1.1 |
| Alegreya Sans | `@fontsource/alegreya-sans` | SIL Open Font License 1.1 |

## Libraries shipped to the browser

| Library | Licence |
| --- | --- |
| three | MIT |
| Basis Universal transcoder (`basis_transcoder.js`, `basis_transcoder.wasm`), Binomial LLC; copied from `three/examples/jsm/libs/basis` into the build at `basis/` and loaded by three's `KTX2Loader` | Apache-2.0 |
| react, react-dom | MIT |
| @supabase/supabase-js | MIT |
| lucide-react | ISC |
| three.js `Sky` addon (`web/src/game/engine/sky.ts`) | MIT | Included in the existing `three` dependency; source: https://github.com/mrdoob/three.js/blob/r186/examples/jsm/objects/Sky.js |

## Graphics Batch 1 additions

| Asset/source | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| `web/src/game/assets/toposcope_sunset_1k.hdr` | Poly Haven Toposcope Sunset HDRI, https://polyhaven.com/a/toposcope_sunset | CC0 1.0 | Yes |

The HDRI is used only as a filtered image-based light source (PMREM); the visible
backdrop is the three.js physical `Sky` addon. The asset was downloaded from the
Poly Haven 1K HDR endpoint on 2026-12-07; SHA-256:
`9cd21b7c45380368a87fe6a0251461faae5dd94a81b9d570762a74972d553f12`.

## Development-only tools

| Tool | Licence |
| --- | --- |
| vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite, ws, type packages | MIT |
| typescript, playwright, @electric-sql/pglite | Apache-2.0 |
| KTX-Software 4.4 (`ktx create`), Khronos Group; run by hand by `web/scripts/build-textures.mjs`, not shipped and not run in CI | Apache-2.0 |
| ffmpeg, ffprobe; run by hand by the same script, not shipped | LGPL-2.1-or-later (GPL in some builds) |
