# vendor-assets/ — free asset source packs

Source packs only. These files are a library for the artwork sessions to
draw from — they are NOT game assets and must not be shipped as-is.

Rules:
- Copy only the models you use into `web/public/models/`.
- Register each copied model in the asset register with source + licence.
- Record source + licence in `THIRD-PARTY-NOTICES.md`.
- Convert embedded textures to KTX2.
- Never ship chibi KayKit as-is — retune proportions first.
- Quaternius animals are QAL v1.0, not CC0 — replace them, never except them.

See `MANIFEST.json` for the full pack list, licences, per-session guidance
and the Quaternius replacement map.

Fetch a single file from a cloud session (raw.githubusercontent.com works):
`https://raw.githubusercontent.com/charliebrock2004/veymarch/assets/free-packs/vendor-assets/<path>`
