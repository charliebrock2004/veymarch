# Character artwork 15: player retune on the KayKit rig

Scope: the player body only. Bone-scale retune toward adult proportions (head 0.48, legs 1.18, arms 1.1, hands 0.82, shoulder
width by build 0.95 / 1.0 / 1.08), hand-held items kept at authored size through `heldScale`. No new geometry, texture, shader or
asset. The four primary KayKit bodies (`adv_knight`, `adv_barbarian`, `adv_mage`, `adv_rogue`) were already registered and wired
as the player variants on `main`; all stay under the 16,000-triangle `hero_character` cap.

Method: `scripts/bench.mjs --run cold --tier low --viewport 1280x720`, SwiftShader (counts valid, frame time not). Before = `main`
(`f595775`), after = this branch. Counts are identical.

| view | draw calls | triangles | programs | textures | geometries |
| --- | --- | --- | --- | --- | --- |
| 1 hearthfen_square | 179 → 179 | 638,801 → 638,801 | 60 → 60 | 49 → 49 | 88 → 88 |
| 7 kingsroad_open (hero view) | 252 → 252 | 754,211 → 754,211 | 69 → 69 | 63 → 63 | 157 → 157 |

Low is not made worse. Note the Hearthfen square on `main` already reads above the 120-call / 250k-triangle budget in this
headless count (it includes the whole frame, not only the player); that is pre-existing and not changed here.

Screenshots (`Docs/screenshots/character-artwork-15/`, WebP): `hero-before-low.webp`, `hero-after-low.webp`. Both are the
bench's frozen pose, so the arms are out; the proportion change is the point.

Not done: the realistic human base (PR #92, still open, not duplicated). The retune does not make the stock KayKit frame
realistic; it is the interim, not the final body.
