# Character artwork 01: Low-tier counters

Scope shipped in this branch: player proportion retune and per-beast coat variation on the existing models.
Before = `dfd434e` plus the `mobList` test hook only; after = this branch. Same seed (7), 960x540, quality `low`,
software WebGL (swiftshader), so frame rates here are not comparable between runs; renderer counters are.

| view | draw calls | triangles | geometries | textures | programs |
| --- | --- | --- | --- | --- | --- |
| hero | 179 → 179 | 244,665 → 244,665 | 276 → 276 | 86 → 86 | 59 → 59 |
| wolf | 269 → 269 | 363,618 → 363,618 | 284 → 288 | 96 → 96 | 60 → 60 |
| blackwolf | 113 → 113 | 250,929 → 250,929 | 349 → 353 | 109 → 109 | 63 → 63 |
| hound | 132 → 134 | 270,671 → 272,629 | 374 → 378 | 112 → 112 | 63 → 63 |
| kennel_hound | 65 → 66 | 67,596 → 67,598 | 389 → 393 | 120 → 120 | 64 → 64 |
| deer | 232 → 232 | 305,411 → 305,411 | 404 → 408 | 120 → 120 | 64 → 64 |
| boar | 114 → 114 | 238,362 → 238,362 | 410 → 414 | 121 → 121 | 64 → 64 |

The hero view (the player) is identical. The mob views differ by at most +2 draw calls, +1,958 triangles (hound) and +4
geometries. This branch adds no geometry, texture or shader (bone scales and material tints only), so the difference is
most likely what was in view when each capture ran (mobs wander and the two runs were not frame-locked); that was
not isolated. Low is not made worse by anything the code adds.

Screenshots: `Docs/screenshots/character-artwork-01/`. `player-stock-vs-retuned.webp` shows the three stock bodies
(left) and the same bodies as the player now builds them (right). The in-game `hero-*-low.webp` pair is at a normal
gameplay angle; foliage spikes in them are a software-GL artefact present before and after.

Not measured: High tier (its captures did not finish in time), and any change to mobs (none shipped; see the PR notes).
