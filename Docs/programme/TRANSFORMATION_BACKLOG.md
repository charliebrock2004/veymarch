# Veyrmarch transformation backlog

Companion to `AAA_QUALITY_UPGRADE_PLAN.md`. Written 29 November 2026 against `eb6ca56`.

**How to read a row.** Effort is in agent-days for an autonomous coding agent working with the harness (a human artist's time is listed separately where art is needed). Uncertainty: L = estimate unlikely to move more than 25%, M = could double, H = could triple or the approach may change. "Harness" means the Playwright scripts in `web/scripts` run against `vite preview`. "Device" means a real phone from the reference list in the plan §8.3; a task with a device test is not done until that test has run on hardware.

**Priority.** P0 foundations and blockers. P1 transforms the game. P2 content and polish. P3 long-term.

**Global definition of done** (applies to every task, in addition to its own acceptance):
`npx tsc --noEmit`, `npm test` and `npm run build` pass; the Phase-0 smoke test passes; no new console errors in the harness; old saves (local codex, PGlite world, online realm) load unchanged; quality tiers each checked; any new third-party code or asset recorded in `THIRD_PARTY_NOTICES.md`; `DEVELOPMENT_LOG.md` entry; PR with before/after screenshots at 390x844 and 1280x720.

## Phase 0 — Foundations

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0-01 | P0 | Rewrite the top of `README.md`, close TD-010, PROJECT_AUDIT superseded note, KNOWN_ISSUES P2-2 closed, numbers in OVERHAUL_NOTES corrected — **after** D2 is decided | D2 | Root docs | 0.5 (L) | A new reader learns in the first screen that the web build is the production game and where the plan lives | Doc review by Charlie |
| P0-02 | P0 | Record decisions D1–D7 in `Docs/programme/DECISIONS.md` with date and owner | Charlie | Docs | 0.5 (L) | Every decision has an outcome or is marked open | — |
| P0-03 | P0 | Merge PR #1 to `main` (fast-forward) and set Vercel production branch to `main`; previews from feature branches | D3 | Git, Vercel settings (owner action) | 0.5 (L) | `main` == production commit; a test PR gets a preview URL | Deployment check, `list_deployments` shows `main` |
| P0-04 | P0 | Create `THIRD_PARTY_NOTICES.md` and `Docs/art/ASSET_REGISTER.csv` covering all 14 GLB files (KayKit, Quaternius), the fonts, three.js addons, PGlite, Supabase JS, and any generated art (provenance tool and date) | — | `web/public/models`, `web/public/art`, `package.json` | 1 (L) | Every file under `web/public` has a row with source URL, licence, version/commit, date fetched, modifications | Script `web/scripts/check-assets.mjs` fails CI if a public file lacks a row |
| P0-05 | P0 | Self-host Cinzel and Alegreya Sans (SIL OFL) under `web/public/fonts`, cache in the service worker | P0-04 | `index.html`, `sw.js`, `styles.css` | 0.5 (L) | No request to `fonts.googleapis.com`; fonts render offline | Harness with network blocked after first load |
| P0-06 | P0 | Smoke test in CI: title → new solo character → world → one swing that damages a wolf → save → reload → position and inventory restored. Uses Playwright with SwiftShader | — | `web/scripts/smoke.mjs`, `.github/workflows/ci.yml` | 2 (M) | Runs on every PR and on pushes to `main`, `devin/**`; < 10 min | CI green, deliberate break makes it red |
| P0-07 | P0 | Add `devin/**` and `feature/**` to CI push triggers | — | `ci.yml` | 0.1 (L) | CI runs on agent branches | — |
| P0-08 | P0 | Performance HUD (toggle in Settings > Developer): fps, frame-time p50/p95, draw calls, triangles, textures, geometries, JS heap where available, quality tier, thermal downgrade events; plus `__veyr.perfLog()` that records 60 s to JSON | — | `Game.ts` (perf block), `ui/` | 2 (L) | Numbers match `renderer.info`; JSON downloadable on a phone | Harness reads the JSON |
| P0-09 | P0 | Baseline measurement on real devices: 13 harness views + 5-minute Hearthfen walk + Boe fight, on each reference device, all tiers. Store in `Docs/perf/BASELINE_2026-12.md` | D6, P0-08 | — | 2 + device time (M) | Table filled with measured values, device model, browser version, temperature note | Device |
| P0-10 | P0 | Error reporting (D7): capture uncaught errors and WebGL context loss with build hash, tier, zone; no personal data; opt-out | D7 | `main.tsx`, Settings | 1 (L) | Test error appears in dashboard from a preview deploy | Manual |
| P0-11 | P0 | Save-compatibility fixture tests: commit a v-current local codex, solo PGlite dump and realm SQL fixture; tests load them on every PR | — | `web/server/fixtures`, tests | 1.5 (M) | Breaking a save field fails CI | `npm test` |
| P0-12 | P1 | Fix `frustumCulled = false` on all glTF meshes: compute a bounds sphere that covers the animated pose (expand by 30%) and re-enable culling | P0-08 | `engine/models.ts` | 0.5 (M) | Draw calls drop when actors are off-screen; no popping in the 13 views | Harness counts before/after |
| P0-13 | P1 | Split the 1.2 MB `Game` chunk: lazy-load bosses, music themes and zone builders already split; move the procedural texture and music generators behind dynamic import | — | Vite config, imports | 1 (M) | `Game-*.js` < 900 kB minified; no load-time regression | Build output check in CI |
| P0-14 | P1 | Asset licence check in CI (P0-04 script) | P0-04 | CI | 0.25 (L) | — | — |

## Phase 1 — Rendering and asset foundation

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G-01 | P1 | Image-based lighting: sky dome to 64–128 px cube, `PMREMGenerator`, `scene.environment`, update on zone change and every in-game hour (amortised over frames) | P0-08 | `engine/sky.ts`, `Game.ts` lighting | 2 (M) | Characters and metal pick up sky colour; no frame spike > 5 ms at update on desktop | Harness screenshots at 4 hours; perf log |
| G-02 | P1 | World materials to `MeshStandardMaterial` with the painted noise chunk; one shared material factory; roughness per surface type | G-01 | `engine/materials.ts`, `kit.ts`, zones | 4 (M) | ≤ 10 distinct world shader programs; look matches art bible material table; Lambert count in world code → 0 | `renderer.info.programs` count; screenshot review |
| G-03 | P1 | Cascaded shadow maps via three.js `CSM` addon: 3 cascades High, 2 Medium, Low uses blob shadows under actors | G-02 | `Game.ts` sun | 3 (M) | Trees and walls shadowed to 150 m on High; Medium within budget on reference Android | Device |
| G-04 | P1 | Post on Medium: grade + half-res bloom; Low: grade only (fold grade into the output pass to avoid a full-screen pass) | P0-09 | `engine/post.ts` | 1.5 (M) | Medium within budget; Low keeps colour identity | Device |
| G-05 | P2 | Fog in-scatter tied to sun direction; light shafts gated by fog density | G-01 | fog chunk in `kit.ts` | 2 (M) | "Honey shaft" visible in Giant Forest at 9:00 | Screenshot |
| G-06 | P1 | Light probes for characters from the PMREM cube; interior fill-light plan per interior zone | G-01 | `Game.ts`, zone builders | 2 (M) | Characters never black in interiors | Screenshot of Castle, Kennels, Keep, Citadel |
| G-07 | P2 | Spike: `pmndrs/postprocessing` + N8AO vs current composer + GTAO. Adopt only if ≥ 15% faster on the reference Android at equal look | P0-09 | `engine/post.ts` | 2 (H) | Written comparison in `Docs/perf/` | Device |
| G-10 | P1 | Splat-mapped terrain: 4 layers, weight texture per zone, triplanar on slopes > 35°, macro tint | G-02, A-10 | `engine/terrain.ts`, zones | 5 (M) | Paths, dirt and rock visibly distinct; no visible tiling at 2 m and 50 m | Screenshots |
| G-11 | P1 | Shared GPU grass ring for all outdoor zones (density 0 / 0.5 / 1 by tier), wind sway, terrain-coloured | G-10 | `kit.ts`, zones | 3 (M) | Meadow in Hearthfen, Kingdom, Hunt, Mire edges, Wasteland (ash grass); budget held | Device |
| G-12 | P1 | LOD system: `THREE.LOD` or `@three.ez/instanced-mesh` LOD for trees, rocks, buildings, characters (2 levels + impostor for trees) | A-20..A-22 | `engine/`, zones | 4 (M) | Triangles in Hearthfen at Low ≤ 250 k | Harness counts |
| G-13 | P1 | Instancing and merging audit: every repeated prop instanced; static zone geometry merged per material per chunk | G-12 | zones | 3 (M) | Hearthfen Low ≤ 120 draw calls | Harness counts |
| G-14 | P2 | Horizon impostors: next region's landmark visible from each zone | A-20 | zones | 2 (M) | Screenshot shows landmark from every outdoor zone | Screenshot |
| G-15 | P2 | Weather system: state machine (clear, overcast, rain, fog, ash storm), wetness uniform on materials, rain particles near camera only, audio bed, NPCs shelter | G-02 | new `engine/weather.ts` | 5 (M) | 3 zones use it; tier-scaled; save stores state | Harness + device |
| G-16 | P2 | Interior lighting pass for Castle, Kennels, Keep, Citadel using the kit and visible light sources | A-20, G-06 | zone builders | 4 (M) | Art bible warm key + cool fill rule met; budget held | Screenshots |
| A-10 | P1 | KTX2/Basis texture pipeline: `gltf-transform` + `toktx`/basisu in `tools/assets`, `KTX2Loader` in client | P0-04 | `tools/assets`, `engine/models.ts` | 2 (M) | A test texture loads compressed on iOS Safari and Android Chrome | Device |
| A-11 | P1 | Asset import script: Blender export → `gltf-transform optimize` (meshopt, KTX2, prune, dedupe) → `web/public/models`, with size report and register row | A-10 | `tools/assets` | 2 (L) | One command; output under the per-asset budget | CI size check |
| A-20 | P1 | Modular medieval building kit (timber frame, pale stone, plaster, thatch and slate roofs, doors, windows, trim sheet) | A-11, D5 | Blender sources in `art/source`, zones | Art 15–25 days; agent 4 to integrate (H) | Hearthfen rebuilt from the kit with procedural placement kept | Screenshots, budget |
| A-21 | P1 | Rock and cliff set (6 rocks, 4 cliffs, 2 boulders) with LODs | A-11 | same | Art 5–8; agent 1 (M) | Replaces primitive rocks in all outdoor zones | Screenshots |
| A-22 | P1 | Three hero tree species + two bushes + ground plants with cards and impostors | A-11 | same | Art 6–10; agent 2 (M) | Giant Forest and Blackwood rebuilt | Screenshots, budget |

## Phase 2 — Character, animation and combat

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | P1 | Shared humanoid skeleton spec (bone names, rest pose, sockets for hands, back, hip, head) compatible with existing KayKit clip names via retarget map | D4 | `Docs/art/`, `engine/models.ts` | 2 (M) | Spec doc + one KayKit clip retargeted to a test rig in the client | Harness |
| A-02 | P1 | Custom player base mesh (two body types), 12–18 k tris, 7–7.5 heads, 1–2 k texture | A-01, D4, D5 | `web/public/models/player_*.glb` | Art 10–20 days (commission) (H) | Matches art bible §11; replaces `adv_*` for the player | Screenshots, budget |
| A-03 | P1 | Modular equipment on the shared skeleton: head, chest, hands, legs, feet, cloak, back weapon; existing armour sets re-made | A-02 | `play/gear.ts`, `syncGear` | Art 10–15; agent 3 (H) | Every current set visible; no clipping in 10 test poses | Harness pose sheet |
| A-04 | P2 | Foe family hero meshes: goblin, wolf, undead soldier, drowned, toy | A-01 | `play/mobs.ts` | Art 15–25; agent 3 (H) | Each family has 2–3 variants | Screenshots |
| A-05..08 | P2 | Boss models: Cookie, Boe, Finlay, Grave King | A-01 | `play/bosses/*` | Art 8–12 each (H) | Bible silhouette rules met; phases visible on the body | Boss harness |
| N-01 | P1 | Locomotion blend: idle/walk/run/sprint by speed, starts, stops, 180° turn, strafe blend under target lock | A-01 | new `engine/anim/locomotion.ts`, `ModelActor` | 4 (M) | No foot sliding > 5 cm at any speed in the harness capture | Harness video frames |
| N-02 | P1 | Clip-driven attack timing: anticipation/active/recovery from clip markers; data per weapon family in `items.ts` | N-01 | `Game.ts` attack, `data/items.ts` | 4 (M) | Damage frames match blade position in captured frames | Harness |
| N-03 | P1 | Directional hit reactions, stagger, knockdown and get-up, directional deaths for player and humanoid foes | N-01 | `ModelActor`, `mobs.ts` | 3 (M) | Hit from behind plays the back reaction | Harness |
| N-04 | P2 | Upper-body layer (drink, cast, block while moving) | N-01 | `ModelActor` | 2 (M) | Drinking while walking does not freeze the legs | Harness |
| N-05 | P2 | Foot IK on slopes for player and bosses | N-01 | `engine/anim/ik.ts` | 3 (H) | Feet on ground within 3 cm on 20° slopes | Harness |
| N-06 | P2 | Quadruped blend sets for wolves and hounds | A-04 | `mobs.ts` | 2 (M) | — | Harness |
| N-07 | P3 | Blink, look-at, jaw flap for player and named NPCs | A-02 | `ModelActor` | 2 (M) | — | Screenshot |
| K-01 | P1 | Swept hit detection: weapon capsule swept between frames during active window; per-foe hurt capsules; one hit per swing per target | N-02 | `Game.ts` `resolveSwing` → `play/combat/hit.ts` | 4 (M) | All existing combat harnesses pass; a swing that visually misses does not hit | Unit tests for sweep maths; harness |
| K-02 | P1 | Weapon movesets per family (sword, axe, mace, spear, greatsword, dagger): 3 light, heavy, charged, running attack | K-01, N-02 | `data/items.ts`, combat | 5 (M) | Each family feels different (owner playtest), stamina table documented | Harness + owner |
| K-03 | P1 | Poise and stagger for foes and player; heavy breaks poise; "Reeling" bonus tied to poise break | K-01 | `mobs.ts`, `boss*.ts` | 3 (M) | Poise values in data; tested | Unit + harness |
| K-04 | P1 | Telegraph audit: every foe attack ≥ 300 ms body wind-up + audio cue; list in `Docs/design/TELLS.md` | — | `mobs.ts`, `audio.ts` | 2 (L) | Table covers all foes | Review |
| K-05 | P2 | Guard meter and guard break; perfect parry staggers light foes | K-03 | combat | 2 (M) | — | Unit + harness |
| K-06 | P2 | Lock-on target switching and obstruction release | — | lock code | 1.5 (L) | Right stick / swipe switches | Harness |
| K-07 | P2 | Finishers on staggered or downed foes | K-03, N-03 | combat | 3 (M) | — | Harness |
| K-08 | P2 | Foe combos and mix-ups (delayed swings, feints) per family | K-04 | `mobs.ts` | 3 (M) | Wolf fight 10 differs from fight 1 (≥ 3 patterns) | Harness logs |
| C-01 | P1 | Shot system: camera keys, letterbox, hold, skip; data-driven | — | new `engine/shots.ts` | 2 (M) | Existing boss reveals ported to it | Boss harness |
| C-02 | P2 | Boss intros and phase transitions authored with C-01 for all four bosses | C-01 | `play/bosses/*` | 3 (M) | — | Boss harness |
| C-03 | P2 | Region first-entry reveals and landmark first-sight shots | C-01 | zones | 2 (L) | — | Harness |
| C-04 | P2 | Dialogue camera (over-shoulder, DoF on High) | C-01 | dialogue | 2 (M) | — | Screenshot |
| C-05 | P2 | Mark rank-up and boss reward ceremonies | C-01 | UI + camera | 1.5 (L) | — | Screenshot |
| F-01 | P1 | Surface-specific impacts (wood, stone, metal, flesh, bone, toy) with sound and particles | K-01 | `engine/fx.ts`, `audio.ts` | 2 (M) | — | Harness |
| F-02 | P1 | Dust on roll and landing, footstep puffs, prints in mud and snow (decals pooled) | — | `fx.ts` | 2 (M) | — | Screenshot |
| F-03 | P2 | Fire with flicker light on all torches and hearths (light count capped per tier) | G-06 | `fx.ts` | 1.5 (M) | — | Device |
| F-04 | P2 | Ember spell trail, impact light and scorch decal | — | `castEmber` | 1 (L) | — | Screenshot |
| F-05..08 | P2 | Boss signature effects (thread, bell, oath blade, ash) | C-02 | bosses | 4 total (M) | — | Boss harness |
| T-01..08 | P1 | Extract from `Game.ts`, one PR each, no behaviour change: camera, combat, lock-on, player controller, lighting, net glue, codex/marks, shops/dialogue | P0-06 | `Game.ts` → `game/systems/*` | 1–2 each (M) | `Game.ts` < 2,000 lines after all eight | Full harness before/after each |

## Phase 3 — Interface

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| U-01 | P1 | Design system: tokens, type scale, motion durations, focus ring, controller navigation model, component sheet page (`?ui=sheet`) | P0-05 | 3 (M) | All screens use tokens; sheet page renders every component | Screenshot of sheet at 4 sizes |
| U-02 | P2 | Living title screen (3 parallax layers, embers) | U-01 | 1.5 (L) | ≤ 2 ms per frame on reference phone | Device |
| U-03 | P2 | Character cards with portrait render | U-01, A-02 | 2 (M) | — | Screenshot |
| U-04 | P1 | Creator with live 3D preview, body type, face presets, randomise | A-02 | 3 (M) | Choices persist into the world | Harness |
| U-05 | P2 | Loading screen with zone painting and lore line | U-01 | 0.5 (L) | — | Screenshot |
| U-06 | P1 | HUD redesign; boss bar with phase pips | U-01 | 3 (M) | No overlap at 390x844, 844x390 with notch | Harness at 4 sizes |
| U-07 | P1 | Touch layout editor, size slider, mirror; multi-touch stress test (move + look + attack + dodge) | U-01 | 3 (M) | 4 simultaneous touches handled | Playwright touch + device |
| U-08 | P1 | Bag and equipment with item cards, stat deltas, character preview | U-01 | 3 (M) | — | Harness |
| U-09 | P2 | Crafting recipe book | U-08 | 1.5 (L) | — | Harness |
| U-10 | P1 | Journal two-level navigation | U-01 | 2 (M) | Every tab reachable by pad in ≤ 3 presses | Harness with pad events |
| U-11 | P2 | Painted region map with discovery fog and pins | U-01 | 3 (M) | — | Screenshot |
| U-12 | P2 | Dialogue with portrait and choice layout | C-04 | 2 (M) | — | Screenshot |
| U-13 | P2 | Shops comparison layout | U-08 | 1 (L) | — | Screenshot |
| U-14 | P2 | Online worlds and lobby polish | U-01 | 2 (M) | Every error state has plain text | Harness with local realm |
| U-15 | P1 | Settings: tiers with preview, FPS cap, reduced motion, subtitles, text size, colour-blind tells, remap, haptics | U-01 | 3 (M) | Settings persist; remap works for keyboard and pad | Harness |
| U-16 | P2 | Death and respawn screen | U-01 | 1 (L) | — | Screenshot |
| U-17 | P2 | Reward reveal | C-05 | 1 (L) | — | Screenshot |
| U-18 | P1 | Accessibility pass (contrast ≥ 4.5:1 for text, focus order, aria labels, reduced motion) | all U | 2 (M) | axe-core scan clean on menus | Automated scan |
| U-19 | P2 | Haptics: `navigator.vibrate` on Android for hits and parries (iOS Safari does not support it; document) | U-15 | 0.5 (L) | Toggle in Settings | Device |

## Phase 4 — World and content

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| E-01 | P1 | One authored hidden place per zone (cave, crypt, treehouse) with a named reward | A-20..22 | 2 per zone (M) | 9 places, each with a rumour pointing to it |
| E-02 | P2 | One optional mini-boss per outdoor zone | K-03 | 2 each (M) | — |
| E-03 | P2 | One environmental puzzle per zone | — | 1.5 each (M) | — |
| E-04 | P2 | Hearthfen NPC day schedules | I-01 | 3 (M) | Villagers sleep, work, eat |
| E-05 | P2 | Roaming merchant on the Kingsroad | E-04 | 1.5 (L) | — |
| E-06 | P2 | World events: goblin raid on the road; night of the dead in the Wasteland | I-03 | 4 (M) | Both work solo and in realms |
| E-07 | P3 | Hearthfen rebuilds as bosses fall (GAME_DIRECTION idea 14) | A-20 | 6 (H) | — |
| E-08 | P3 | Companion hound from Boe's kennel (idea 28) | A-04, I-01 | 6 (H) | — |
| I-01 | P1 | Navmesh pathing with recast-navigation-js in interiors and towns | — | 4 (M) | Foes path round obstacles in Kennels and Keep |
| I-02 | P1 | Attack tokens (≤ 2 committed attackers), circling and feints | K-04 | 2 (M) | — |
| I-03 | P2 | Perception: sight cone, hearing, search, return home | I-01 | 3 (M) | — |
| I-04 | P2 | Family roles (shield, thrower, shaman healer; wolves flank) | I-02 | 4 (M) | — |
| I-05 | P2 | Night variants and night-only foes | I-03 | 2 (L) | — |
| I-06 | P2 | Named roaming elites that remember you | I-03 | 3 (M) | — |
| R-01 | P1 | Implement D1 (evidence-gated Disciplines) with save migration that keeps spent points | D1 | 3 (M) | Old saves keep every node; new nodes need evidence |
| R-02 | P2 | Weapon-family Marks unlocking one move each | K-02, R-01 | 3 (M) | — |
| R-03 | P2 | Set bonuses that change play | K-02 | 2 (M) | — |
| R-04 | P2 | Boss uniques that open new ways through old zones | E-01 | 3 (M) | — |
| R-05 | P2 | Hearthfen reputation | E-04 | 2 (M) | — |
| R-06 | P3 | Cooking and timed draughts | — | 2 (L) | — |

## Phase 5 — Multiplayer and stability

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| M-01 | P1 | Online Chapter II and online codex (realm DB migration, idempotent, tested on PGlite and a Supabase branch) | P0-11 | 4 (M) | Existing realms open unchanged; Chapter II playable online |
| M-02 | P1 | Remote animation sync: send action id + normalised clip time; interpolate | N-02 | 2 (M) | Remote swings match local swings in a two-browser harness |
| M-03 | P1 | Boss scaling by party size; revive prompt | M-01 | 2 (M) | — |
| M-04 | P2 | Server-side checks on enemy damage claims (bounds by foe kind and time) | M-01 | 3 (M) | Forged packet rejected in RPC tests |
| M-05 | P2 | Party frame with Marks | U-06 | 1 (L) | — |
| M-06 | P2 | Shared world events (E-06) in realms | E-06 | 2 (M) | — |
| M-07 | P3 | Co-op boss needing two different Marks | R-02 | 5 (H) | — |
| M-08 | P2 | Realtime event budget monitor and backoff (Supabase free tier 100 events/s) | — | 1 (L) | Warning before limit |
| M-09 | P1 | 4-player 60-minute soak test with the local realm and two real phones on Supabase | M-02 | 2 + device (M) | No desync reports; log attached |

## Phase 6 — Production quality

| ID | Pri | Task | Depends | Effort | Acceptance |
| --- | --- | --- | --- | --- | --- |
| Q-01 | P0 | Release checklist (`Docs/ops/RELEASE_CHECKLIST.md`) used on every production deploy | P0-03 | 0.5 | Signed off in each release PR |
| Q-02 | P1 | Device matrix run before each phase exit | P0-09 | 1 per run + device | Table updated |
| Q-03 | P1 | Visual regression: harness screenshots compared to approved set with tolerance | P0-06 | 2 | CI flags unexpected changes |
| Q-04 | P1 | Memory soak: 30 min zone-hopping, heap growth < 10% | P0-08 | 1 | — |
| Q-05 | P2 | Load-time optimisation pass (preload hints, chunk order, PGlite deferred until Single Player) | P0-13 | 2 | First playable meets budget on reference Android |
| Q-06 | P2 | Crash-free sessions ≥ 99% over 14 days from error reporting | P0-10 | — | Dashboard |
| Q-07 | P3 | Unity re-evaluation report per plan §9 | Phase 1 exit | 2 | Written recommendation with device numbers |
