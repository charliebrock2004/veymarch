# Third-party notices

Every file shipped under `web/public` is listed in `Docs/art/ASSET_REGISTER.csv`; CI fails when one is not (`web/scripts/check-assets.mjs`).

## Art and models

| Asset | Source | Licence |
| --- | --- | --- |
| `web/public/models/adv_*.glb`, `skeleton_*.glb` | KayKit Adventurers and Skeletons, Kay Lousberg | CC0 1.0 |
| `web/public/models/animal_*.glb` | Quaternius | CC0 1.0 |
| `web/public/art/*.webp`, `web/public/icon*` | Not recorded in the repository | Provenance: ask owner |

## Fonts (bundled into the build from npm)

| Font | Package | Licence |
| --- | --- | --- |
| Cinzel | `@fontsource/cinzel` | SIL Open Font License 1.1 |
| Alegreya Sans | `@fontsource/alegreya-sans` | SIL Open Font License 1.1 |

## Libraries shipped to the browser

| Library | Licence |
| --- | --- |
| three | MIT |
| react, react-dom | MIT |
| @supabase/supabase-js | MIT |
| lucide-react | ISC |

## Development-only tools

| Tool | Licence |
| --- | --- |
| vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite, ws, type packages | MIT |
| typescript, playwright, @electric-sql/pglite | Apache-2.0 |
