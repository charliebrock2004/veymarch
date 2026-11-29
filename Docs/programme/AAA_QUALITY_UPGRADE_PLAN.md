# Veyrmarch: AAA-ambition quality upgrade plan

Written 29 November 2026. Audited build: branch `devin/veyrmarch-overhaul`, commit `eb6ca56`, the build serving https://veyrmarch.vercel.app.

Companion documents:

| Document | What it holds |
| --- | --- |
| `Docs/programme/DEVIN_TRANSFORMATION_MANDATE.md` | The instructions to hand to Devin |
| `Docs/programme/TRANSFORMATION_BACKLOG.md` | Every task with an ID, priority, dependencies, effort, acceptance and tests (deliverable 5) |
| `Docs/art/ASSET_AND_GRAPHICS_PIPELINE.md` | Rendering, 3D assets, animation, textures, audio |
| `Docs/programme/REUSABLE_CODE_RESEARCH.md` | OpenWiki status, open-source code, asset sources, licences |

## 0. Read this first

**What Veyrmarch can become.** A stylised-real, atmospheric, phone-first browser action RPG with weighty combat, memorable absurd bosses and a world that marks you for what you do. That is a credible, distinctive target.

**What it cannot become on this stack and budget.** Red Dead Redemption 2, GTA VI or Kingdom Come II fidelity. Those games rest on thousands of artist-years, motion capture, and console or PC rendering features (path-traced or baked global illumination, virtualised geometry, streaming of tens of gigabytes) that a browser on a phone cannot run. This plan uses those games as **standards for craft**: composition, lighting intent, animation weight, density of meaning in a scene, and the care in each interaction. It does not promise their pixels.

**The realistic visual ceiling** is the level of well-made stylised games: Valheim's atmosphere, Tunic's readability, Sea of Thieves' water and light. The existing `Docs/VISUAL_AUDIT.md` reached the same conclusion; this plan agrees and makes it measurable.

**The biggest single finding** is not graphical. The live game is the web build, but the repository's governing documents still describe the web build as a frozen reference for a Unity game. Every agent so far has had to work around that contradiction. Fixing the project's authority (Phase 0) is the cheapest, highest-value change available.

## 1. How this audit was done, and its limits

| Step | Done | Evidence or limit |
| --- | --- | --- |
| Production deployment identified | Yes | Vercel project `veyrmarch` (`prj_oeaYJF…`), latest production deployment `dpl_3ByAL6yFN85Dz34oVKUksU7Qd4pN`, READY, created 23 Nov 2026 15:34 UTC from `devin/veyrmarch-overhaul` @ `eb6ca56dcb0d…`. The four previous production deployments are all from the same branch. |
| Live page fetched | Yes, HTML only | Fetched through the Vercel connector: served `index.html` references the same stylesheet hash (`index-D4O___Am.css`) as a local build of `eb6ca56`. The JS entry hash differs (`Cfzyp6nz` live vs `5pWR2Yae` local), which is expected because the Supabase variables are baked in at build time on Vercel. The shell in this environment cannot reach `*.vercel.app` directly. |
| Branches and history compared | Yes | `main` is `fac5197` (6 Oct 2026). `devin/veyrmarch-overhaul` is 98 commits ahead and `main` is a strict ancestor, so PR #1 fast-forwards. `claude/lucid-rubin-95ao1j` (9 Oct) is also an ancestor of the overhaul branch. The overhaul branch is a superset of every branch. |
| PR #1 | Read (web page) | Open, unmerged, 98 commits, no reviews. Its description already flags the Marks/Talents conflict. Check status was not visible to this session. |
| Tests | Yes | `npm test` in `web/`: **80 pass, 0 fail**, 19.3 s (OVERHAUL_NOTES still says 67). |
| Production build | Yes | `npm run build` passes (tsc + Vite, ~15 s). See §8 for sizes. |
| .NET simulation tests | **No** | No .NET SDK in this environment. Not claimed. |
| Unity project | Read only | 66 C# files, ~12,400 lines. Never opened in Unity by anyone (KNOWN_ISSUES ENV-1 still true). |
| Played the game | Partly | Local `vite preview` of `eb6ca56` in headless Chrome with software WebGL (SwiftShader), title screen to the world on a landscape phone viewport (844x390, Low), title and menus on portrait phone (390x844) and desktop (1280x720, High). See §2.5. Software rendering runs at a few frames per second, so this proves flow and layout, **not** feel or frame rate. No real phone, GPU, gamepad or audio check was possible. |
| OpenWiki | **Not available** | No OpenWiki or wiki MCP connector is configured in this session (tool search found none). Nothing in this plan claims an OpenWiki query. |
| Web research | Yes | Licences and repositories in `REUSABLE_CODE_RESEARCH.md`; each row says whether the licence was confirmed this session. |

Nothing in this plan is a real-device performance number. Where a number is a target, it says so.

## 2. What exists today (verified, not from the docs)

### 2.1 Stack and size

| Item | Verified state |
| --- | --- |
| Client | React 19, TypeScript 5.7, Vite 6, three.js 0.186, Tailwind 4 |
| Backend | Supabase (Postgres + Realtime) for online realms; the same SQL runs in the browser through PGlite for single player |
| Code | `web/src` + `web/server`: ~40,600 lines. `Game.ts` alone is **5,377 lines** (docs say 4,450 and 4,900: it keeps growing) |
| Content | 9 zones (Hearthfen/forest, castle, Kingdom, Hunting Grounds, Kennels, Mire, Black Keep, Wasteland, Citadel), bosses Cookie, Boe, Finlay, Grave King, 30+ creature kinds, quest chain, shops, shrines, fast travel |
| Systems built | Light/heavy/3-hit combo, charge, roll with i-frames, block, timed parry, riposte, target lock, critical blows, backstab and reeling openings, one spell (Ember), stamina, XP and levels to 25, armour sets and item modifiers, crafting, gathering, mining gates, Marks (10, three ranks), Talents (4 trees), bestiary ranks, deeds, rumours, Places, 22 hidden finds, bounties, boss rematches, naming the dead, cold open, trophy rack, character card, minimap, offline service worker, save to file |
| Multiplayer | Realms up to 4 players; server owns items, loot, progress and boss health; one client ("runner") simulates enemies |
| Tests | 80 Node tests (rules, quests, talents, marks, renown, naming, mining, codex, identity, server RPC on PGlite); seven Playwright harness scripts in `web/scripts` that are **not** in CI |
| CI | `.github/workflows/ci.yml` runs .NET and web build/tests on push to `main`, `claude/**`, `slice/**` and on pull requests. Pushes to `devin/**` are only checked through PR #1 |

### 2.2 Rendering, measured from the code

| Area | State at `eb6ca56` |
| --- | --- |
| Materials | 71 `MeshLambertMaterial`, 16 `MeshPhongMaterial`, 21 `MeshStandardMaterial` (mostly on glTF models), 30 `MeshBasicMaterial`. The world is still almost entirely non-PBR |
| Textures | Generated on a canvas at runtime (`engine/textures.ts`). No image textures on the world, no KTX2, no texture compression |
| Models | 14 glTF/GLB files in `public/models` (4.5 MB): KayKit adventurers and skeletons, Quaternius animals, loaded with Meshopt. Everything else is procedural primitives |
| Animation | glTF clips scrubbed by game state (`ModelActor.pose`) for modelled actors; hand-written procedural poses (`engine/rig.ts`) for the rest and as fallback. No blend trees, no root motion, no IK, no additive layers |
| Lighting | Hemisphere + one directional sun + point lights. **No image-based lighting**: no `PMREMGenerator`, no `scene.environment`. ACES filmic tone mapping |
| Shadows | One directional shadow map, PCF, 4096 px over ~110 m on High, 1024 on Medium, off on Low. No cascades |
| Post | High only: GTAO ambient occlusion, Unreal bloom, colour grade, vignette, damage flash. Medium and Low get no post. MSAA from the renderer on Medium and High |
| Culling and LOD | **No `THREE.LOD` anywhere.** 8 `InstancedMesh` uses. Every glTF mesh is set to `frustumCulled = false` in `engine/models.ts`, so off-screen characters are always drawn |
| Water | One shared animated shader (ripples, Fresnel sky, glitter, bank foam) |
| Weather | Per-zone particles (smoke, ash, mist). No rain, snow or wind system that affects the world |
| Measured cost (headless, from OVERHAUL_NOTES) | Hearthfen at **Low** quality: ~740,000 triangles in ~250 draw calls. Not yet reduced for phones |

### 2.3 Combat, measured from the code

`resolveSwing()` in `Game.ts` tests every foe once, at one instant, against a radius and an arc in front of the player. Weapon families change the arc and reach only; every weapon uses the same three light swings and one heavy. Feedback already present: hit-stop (55 ms light, 90 ms heavy), camera shake, sparks, damage numbers, crits, a blade trail. Foes run a clear state machine (`idle → chase → tell → active → recover`, `stagger`, `dead`) mapped onto clips. Combat is, as GAME_DIRECTION says, the best thing in the game. Its ceiling is set by the single-instant hit test and the shared moveset.

### 2.4 Interface

React overlay with a leather-and-brass CSS theme, painted key art (strong), SVG item icons drawn in code, safe-area insets handled, gamepad polling in `Game.ts`, touch controls in `ui/Controls.tsx`. Fonts load from Google Fonts at runtime, which fails offline (the service worker does not cache them) and sends player IP addresses to Google. The title screen is the most finished screen in the game.

### 2.5 Observed in play (headless, 29 Nov)

Local `vite preview` of `eb6ca56`, headless Chrome, SwiftShader, landscape phone viewport 844x390 with touch, **Low** quality. Screenshots were reviewed, not archived in the repo.

| Observation | Note |
| --- | --- |
| Title to controllable character: **46 s** in this environment, of which most is the single-player database opening ("Opening your worlds on this device…") | Software rendering inflates this; measure on a phone (P0-09). The single-player flow for a new player needs six taps (Single Player → New Character → Create → Continue → New World → Create) |
| Counts at spawn (Kingsroad cold open), Low: **119 draw calls, 303 k triangles, 36 shader programs, 282 textures, 248 geometries** | Valid as counts. 36 programs reflects the mixed material types (C6). Triangles already above the Low phone budget at the very first view |
| The player, seen from behind for the whole game, reads as a brown hooded sack at phone size: no readable shoulders, arms or weapon silhouette | Strongest single argument for A-02 and A-03 |
| HUD on a landscape phone: the vitals panel takes about a quarter of the width; the hint banner overlaps the objective and centre of view; the interaction prompt ("Rest (your bedroll)") sits over the action cluster | U-06, U-07 |
| Bag on a landscape phone: equipment slots, a large empty grid and an empty detail column ("Tap an item.") | U-08 |
| Desktop 1280x720 High: the title screen renders well; High quality in software rendering is too slow for this harness to reach the world in 20 minutes, which is a harness limit, not a game finding | — |
| Fonts: Google Fonts blocked in the harness; the game fell back to system serif without breaking layout | P0-05 |

## 3. Reconciling the old documents

| Document (date, commit) | Claim | True now? | Resolution |
| --- | --- | --- | --- |
| README (7 Oct) | "A third-person RPG for iOS and Android, built in Unity 6" | **No.** The shipped game is the web build | Rewrite the top of README (P0-01) |
| PROJECT_AUDIT (6 Oct, `claude/lucid-rubin`) | Web build "kept as a behavioural reference, not extended" | **No.** 98 commits of features since | Supersede with this plan; keep the file as history |
| TECHNICAL_DEBT TD-010 | "Keep `web/` frozen; do not add systems there" | **Contradicts reality** | Close TD-010 by owner decision D2 |
| KNOWN_ISSUES P2-2 | Production serves the pre-Phase-2 build `6120c5b` | **No.** Production is `eb6ca56` | Close |
| KNOWN_ISSUES WEB-3 | 74–195 draw calls, ≤0.8 M triangles | Partly. Hearthfen now ~250 draw calls at Low | Replace with the budget table (§8) |
| VISUAL_AUDIT (22 Nov, `707cc91`) | No glTF loader, no AO, no AA after post, flat water | **No.** Commits `a9aaca7`, `8a17237`, `00f1745`, `dcd966d` added GTAO, MSAA, height fog, glTF + Meshopt, water shader | Its roadmap items Q1, Q3, Q5, Q6 and part of M1 are done. Q2 (IBL), Q4 (cascades), Q7 (dense ground cover outside two zones), Q9, Q10 and most M-items remain |
| VISUAL_AUDIT scores | Characters 2/10, animation 2/10 | Improved by modelled KayKit/Quaternius actors; still low because clips are scrubbed, not blended | Re-score after Phase 1 |
| GAME_DIRECTION (22 Nov) | "No classes and no skill points" | Conflicts with the **design bible §10**, which says ranks rise "by use and by spending skill points from levels and books" | See decision D1 |
| OVERHAUL_NOTES (23 Nov) | 67 tests; `Game.ts` ~4,900 lines | 80 tests; 5,377 lines | Update numbers when next edited |
| Art bible §3 | **DECIDED: stylised-real**, humans 7–7.5 heads, "not chibi, not Fortnite" | The KayKit adventurer models are chunky and big-headed; `ModelActor` shrinks heads with `headScale` as a patch | See decision D4 |
| Art bible §27 | Player 12–18k tris, NPC 6–8k, LOD1 for all | No LODs exist | P1 work in the pipeline doc |
| PR #1 description | Mergeable | `main` is an ancestor; it fast-forwards | Decision D3 |

## 4. Design conflicts and recommended resolutions

| ID | Conflict | Recommendation | Why |
| --- | --- | --- | --- |
| C1 | **Marks vs Talents.** Marks are evidence-earned passives. Talents spend one point per level in four trees (Might, Guard, Ember, Way). GAME_DIRECTION says no skill points. | **Keep both, reconcile them with the bible.** Bible §10 already allows points from levels. Make Talents *evidence-gated*: a talent node opens only when the related Mark (or use counter) has reached a threshold, and points come from levels. Marks stay automatic. Rename the Journal tab to "Disciplines" to match the bible. | Preserves "you become what you do" (you can only invest where you have practised) and keeps the player agency of spending points. No existing save loses anything: spent points stay spent; locked nodes that a save already owns stay owned. |
| C2 | **Web vs Unity as the production game.** | Make the web build the production game in the governing docs. Freeze the Unity track (do not delete). See §9. | All content, players and saves are in the web build. Unity has never compiled in Unity. |
| C3 | **Duplicated rules** (`web/src/game/rules.ts` vs `Veyr.Sim`) | Stop treating `Veyr.Sim` as authority for the web game. The web game's authority is its own TypeScript rules plus the SQL functions in `web/server/schema.sql`. | Two authorities that disagree is worse than one. |
| C4 | **Stylised-real vs KayKit chunk** | Short term, keep KayKit (it is a large improvement and CC0). Long term, commission or build one custom player base mesh and a shared humanoid rig at 7–7.5 heads, and retarget the existing clip names onto it. | The player is on screen 100% of the time; it is the asset with the highest return. |
| C5 | **"No daily reset" vs bounties** | Already resolved in code (standing board). Keep. | — |
| C6 | **Art bible "one lit shader" vs 4 material types** | Converge on `MeshStandardMaterial` (with the existing painted noise chunk injected) plus one foliage, one water, one VFX shader, as the bible says. | Fewer shader programs, consistent light response, IBL works. |

## 5. Graphics and visual quality: findings and direction

The direction stays the art bible's **stylised-real** with VISUAL_AUDIT's "Painted Dusk" lighting language. The order below is by visual gain per unit of risk. Task IDs refer to the backlog.

### A. World and environments

| Finding | Direction | Backlog |
| --- | --- | --- |
| Terrain is one vertex-coloured sheet with a single detail texture | Splat-mapped terrain: 4 layers (grass, dirt, rock, path) per zone from a weight texture, triplanar on slopes, macro variation noise to break tiling | G-10 |
| Ground cover dense in Hearthfen and Kingdom only | Shared GPU grass ring for every outdoor zone, density by tier, wind-animated, coloured from the splat | G-11 |
| Buildings are bevel-less boxes | A modular medieval kit (timber frame, pale stone, roof, trim sheet) built once, used everywhere. Keep procedural *placement*, replace procedural *geometry* | A-20 |
| Rocks and cliffs are primitives | A sculpted rock and cliff set (6 rocks, 4 cliff pieces), reused with tint | A-21 |
| Trees read at distance, poor close up | Three hero tree species with cards and impostor LODs | A-22 |
| Horizon is fog | Impostor landmarks ("horizon hunger" pillar): next region's castle or tower always visible from the current one | G-14 |
| No weather beyond particles | Rain, wind and fog fronts per zone, driven by one weather state that affects wetness on materials, particle density, audio and NPC behaviour | G-15 |
| Interiors are dark corridors | Each interior gets a light plan: visible fires and windows, baked AO on the kit, warm key + cool fill rule from the art bible | G-16 |

### B. Lighting and rendering

| Finding | Direction | Backlog |
| --- | --- | --- |
| No IBL | Render the sky dome to a small cube map with PMREM on zone or hour change; set `scene.environment`. Required for PBR to look right | G-01 |
| World on Lambert/Phong | Migrate world materials to `MeshStandardMaterial` with the painted chunk preserved, roughness/metal maps from the trim sheets | G-02 |
| One shadow map | Cascaded shadows (three.js `CSM` addon): 3 on High, 2 on Medium, blob shadows on Low | G-03 |
| Post only on High | Medium gets grade + cheap bloom; Low gets grade only (bible §26 says Low must keep the grade) | G-04 |
| Atmosphere | Height fog exists. Add sun-direction in-scatter colour and light shafts tied to fog density for "honey shaft" moments | G-05 |
| Global illumination | Not feasible at runtime on phones. Use baked vertex AO on the kit, light probes (`LightProbe` from the cube map) for characters, and hand-placed fill lights in interiors | G-06 |
| Post stack | Evaluate moving to `pmndrs/postprocessing` (single merged effect pass) with N8AO instead of GTAO. Only adopt if it measures faster on the reference devices | G-07 |

### C. Characters and creatures

| Finding | Direction | Backlog |
| --- | --- | --- |
| Player, villagers: KayKit adventurers with head shrink | Custom player base mesh (male/female body variants, 7–7.5 heads), 12–18k tris, one shared humanoid skeleton, modular armour slots that skin to it | A-01, A-02 |
| Armour is grafted geometry | Modular equipment: head, chest, hands, legs, feet, cloak, back weapon, each a skinned mesh on the shared skeleton, swapped at runtime (the current `syncGear` interface stays) | A-03 |
| Goblins, undead, beasts share kits | One hero mesh per foe family (goblin, wolf, undead soldier, drowned, toy) with 2–3 variants by material and attachment | A-04 |
| Bosses are procedural or reused models | Each boss gets a bespoke model and move set: Cookie, Boe, Finlay, Grave King, in that order of player reach | A-05..A-08 |

### D. Animation

Target: weight, anticipation and follow-through in every attack, and no visible popping.

| Need | Direction | Backlog |
| --- | --- | --- |
| Locomotion | 1D blend (idle–walk–run–sprint) by speed, with start, stop and 180° turn clips; strafe blend for target lock | N-01 |
| Attacks | Per weapon family: 3 light, 1 heavy, 1 charged, 1 running attack, each with authored anticipation, active window and recovery, driving gameplay timing from clip events | N-02 |
| Reactions | Directional hit reactions (front, back, left, right), stagger, knockdown and get-up, deaths by direction | N-03 |
| Layers | Upper-body layer for drinking, casting and blocking while moving | N-04 |
| Feet | Two-bone foot IK on slopes for player and bosses (the procedural rig already knows ground height) | N-05 |
| Creatures | Quadruped locomotion blend and pounce/bite/howl sets for wolves and hounds | N-06 |
| Faces | Blink, look-at and jaw-flap on dialogue for the player and named NPCs; no full facial capture | N-07 |

### E. Cinematics and presentation

Boss reveals already exist (camera sweep, name card, line). Extend them into a small, data-driven **shot system**: a list of camera keys, a letterbox, a hold, a skip. Use it for boss intros and phase changes, region reveals on first entry, Mark rank-ups (a short close-up of the new charm), and the first sight of each landmark. Dialogue gets an over-the-shoulder framing with depth of field on High. Backlog C-01..C-05.

### F. Effects and atmosphere

Present: sparks, blade trail, hit-stop, shake, smoke, ash, mist. Missing: impact decals and surface-specific hits (wood, stone, flesh, bone, metal), dust on roll and landing, footstep puffs and prints in snow and mud, fire with light flicker on all torches, ember spell trail and impact light, boss-signature effects (Cookie's thread, Boe's bell, Finlay's blade oath, the Grave King's ash), rain splashes and wet sheen. Blood stays restrained (bible: "grief, not gore-poster"). Backlog F-01..F-08.

## 6. Gameplay transformation

### Combat (backlog K-01..K-12)

1. **Swept hit detection.** Replace the single-instant arc test with a swept capsule along the weapon's path during the clip's active frames, using per-foe hurt capsules. This is the change that makes everything else feel right: hits land where the blade is.
2. **Weapon movesets** per family (sword, axe, mace, spear, greatsword, dagger), data-driven: timings, stamina, poise damage, reach, from `items.ts`.
3. **Poise and stagger**: every foe has poise that heavy blows break; staggered foes take openings (the "Reeling" bonus already exists).
4. **Telegraphs**: every foe attack gets a body wind-up of at least 300 ms and one readable audio cue; colour is never the only tell (art bible "readable combat").
5. **Parry and guard**: guard meter on block; perfect parry staggers light foes; Still Hand Mark widens the window (already exists).
6. **Lock-on**: lock exists; add switch-target with the right stick or swipe, and auto-release rules on camera obstruction.
7. **Finishers** on staggered or downed foes (GAME_DIRECTION idea 13).
8. **Enemy combos and mix-ups** so the tenth wolf fight differs from the first.

### Enemies and AI (backlog I-01..I-08)

- Replace straight-line chase with navmesh paths (recast-navigation-js) in interiors and towns.
- Attack tokens: at most two attackers commit at once; the others circle and feint. (Pack turn-taking exists; formalise it.)
- Roles per family: goblin skirmisher, shield, thrower, shaman who heals; wolves flank; undead advance in lines.
- Perception: sight cone, hearing (sprint and combat noise), lose-and-search state, return home.
- Night variants: some foes only at night, stronger packs, quieter stealth for the player.
- Named roaming elites that remember killing you (GAME_DIRECTION idea 33).

### Exploration (backlog E-01..E-08)

Each zone gets, at minimum: one hidden place with a named reward (finds exist; add authored spaces, not just caches), one optional mini-boss, one environmental puzzle, one landmark with a view, and one rumour that points at it. Add a roaming merchant, NPC day schedules in Hearthfen, and two world events (a goblin raid on the road, a night of the dead in the Wasteland).

### Progression (backlog R-01..R-08)

Resolve C1 first. Then: weapon-family Marks that unlock one move each (idea 11), set bonuses that change play (not only numbers), boss uniques that change how old zones play (Valheim lesson in GAME_DIRECTION), cooking and draughts tied to Maker's Hands, reputation with Hearthfen that unlocks traders and dialogue.

### Multiplayer (backlog M-01..M-08)

Keep the Realms architecture and every existing world. Improve: shared boss encounters with scaled health and a revive prompt, a co-op-only optional boss that needs two different Marks (idea 24), shared world events, Marks shown on the party frame, better remote animation (send action id and clip time, not only pose), and a server-side check of enemy damage numbers before any public matchmaking. Online Chapter II must be finished before any new online content.

## 7. UI and UX: screen-by-screen

Design system first (U-01): a token sheet (colour, type scale, spacing, radius, motion durations), self-hosted fonts, an icon style guide for painted icons, a focus ring and controller navigation model that every screen uses.

| Screen | Now | Change | Backlog |
| --- | --- | --- | --- |
| Title | Strong painting, static | Three-layer parallax, drifting embers, menu sound; keep it light on phones | U-02 |
| Main menu, character select | Functional lists | Character cards with a 3D portrait render, last played, level, Marks | U-03 |
| Character creator | Colour swatches | Live 3D preview with rotate, body type, face presets, hair, scars; randomise | U-04 |
| Loading | Bar | Zone painting with a rumour or lore line; later the campfire scene (idea 38) | U-05 |
| HUD | Vitals, minimap, objective | Diegetic-leaning: thinner bars, stamina near the character on touch, fade when idle, boss bar with phase pips | U-06 |
| Touch controls | Stick and buttons | Repositionable layout editor, size slider, left-handed mirror, larger hit areas, multi-touch test | U-07 |
| Bag, equipment | Grid and text | Item cards with painted icon, stat deltas against equipped, rotating character preview | U-08 |
| Crafting | List | Recipe book with missing-material highlights and a craft animation | U-09 |
| Journal (quests, Marks, talents, bestiary, Places, bounties, deeds) | Many tabs | Two-level navigation, progress bars, bestiary portraits from in-game renders | U-10 |
| Map | Shrine map | Painted region map with fog of discovery, pins, rumour markers | U-11 |
| Dialogue | Text box | Portrait, name plate, speaker camera, choice wheel on gamepad | U-12 |
| Shops | List | Two-column buy/sell with comparison | U-13 |
| Online worlds, lobby | Forms | Clear world cards, presence dots, copy-code, error states written in plain words | U-14 |
| Settings | Some | Quality tiers with a preview, FPS cap, motion reduction, subtitles, text size, colour-blind tell colours, control remap, haptics toggle | U-15 |
| Death and respawn | Overlay | Short slow fade, what killed you, "Much-Buried" progress | U-16 |
| Rewards | Card | Item reveal with rarity light, Mark rank-up ceremony | U-17 |
| Accessibility pass | Partial aria | Contrast check, focus order, reduced motion, hold-to-toggle options | U-18 |

## 8. Architecture and performance

### 8.1 Architecture (incremental, no rewrite)

`Game.ts` is one 5,377-line closure. Extract systems as they are next touched, behind small interfaces, in this order: camera, combat resolution, lock-on, player controller, lighting/time of day, net glue, codex/marks, shops/dialogue. Each extraction is its own PR with no behaviour change and a Playwright harness run before and after (backlog T-01..T-08). Target: `Game.ts` under 2,000 lines by the end of Phase 2.

### 8.2 Build and download (measured locally, `eb6ca56`)

| Chunk | Size | gzip |
| --- | --- | --- |
| `Game-*.js` | 1,207.7 kB | 352.8 kB (over Vite's 1,200 kB warning) |
| `index-*.js` (UI shell) | 334.9 kB | 102.0 kB |
| `solo-*.js` | 687.7 kB | 165.5 kB |
| PGlite wasm + data | 10.1 MB + 6.3 MB | 3.4 MB (wasm) |
| `public/models` (14 GLB) | 4.5 MB | Meshopt-compressed already |
| `public/art` | 1.4 MB | WebP |
| `dist/` total | 25 MB | — |

### 8.3 Performance budgets (targets, not measurements)

Reference devices to buy or borrow before Phase 1 exits: one mid-range Android (e.g. a 2023 Snapdragon 6-series phone), one older iPhone (iPhone 12 class), one current iPhone, one integrated-GPU laptop, one desktop with a discrete GPU.

| Budget | Phone Low | Phone Medium | Desktop High |
| --- | --- | --- | --- |
| Frame time | 33.3 ms (30 fps) stable, p95 < 40 ms | 33.3 ms, p95 < 40 ms | 16.7 ms (60 fps), p95 < 20 ms |
| Draw calls per view | ≤ 120 | ≤ 180 | ≤ 400 |
| Triangles per view | ≤ 250 k | ≤ 450 k | ≤ 1.5 M |
| Texture memory | ≤ 96 MB | ≤ 160 MB | ≤ 512 MB |
| JS heap after 30 min | ≤ 250 MB, no growth > 10% | ≤ 300 MB | ≤ 600 MB |
| Download before title is interactive | ≤ 600 kB gzip | same | same |
| First playable (4G, cold cache) | ≤ 20 s | ≤ 20 s | ≤ 10 s |
| Zone switch | ≤ 3 s | ≤ 3 s | ≤ 1.5 s |
| Thermal | 20 min play without the auto-downgrade dropping a tier | — | — |

Today Hearthfen at Low draws ~250 calls and ~740 k triangles in the headless harness: about double the phone budget. Headless numbers are counts (valid) not times (invalid). Times come only from real devices (backlog P-01).

### 8.4 Quality tiers

Keep Low, Medium, High; add **Ultra** for desktop. Every visual task in the backlog states what it does on each tier. Low must keep the grade, the honey light and every boss tell (art bible §26).

## 9. Browser vs Unity: recommendation

| Criterion | A. Continue three.js | B. Unity becomes production | C. Hybrid (web now, Unity later) |
| --- | --- | --- | --- |
| Visual ceiling | Stylised-real with PBR, IBL, CSM, SSAO. No runtime GI, limited post on phones | Higher: URP with baked GI, better shadows, Shader Graph, mature LOD and streaming. On phones, close to A in practice | Both, eventually |
| Gameplay capability | All current systems exist here | None of the content exists here; sim rules exist | Content would be built twice |
| Mobile performance | Browser overhead; Safari WebGL limits; no thermal APIs | Native apps run better on the same phone | — |
| Multiplayer | Working Realms on Supabase | Would need Netcode/UGS rebuild | Two stacks |
| Development cost | Lowest: one codebase, existing agent workflow | Highest: port 9 zones, 4 bosses, UI, saves, backend | Highest overall |
| Asset pipeline | glTF + KTX2 + Meshopt (all standard) | FBX/Prefab; the same source assets in Blender work for both | Shared source assets |
| Maintainability | `Game.ts` is the risk; fixable incrementally | Clean architecture on paper, never compiled | Two codebases |
| Deployment | Vercel, instant, no store review | App Store and Play Store, review cycles, accounts | Both |
| Time to a high-quality result | Months | A year or more before parity | Longest |
| Verified state | Live, played, tested (80 tests) | **Never opened in Unity, never run on a device** | — |

**Recommendation: A now, with a dated re-evaluation gate.** Formally make the web game the production game and freeze the Unity track (keep it in the repo, stop CI from depending on it if it slows work, do not delete). Re-evaluate at the end of Phase 1 using real-device measurements: if the reference mid-range Android cannot hold 30 fps on Medium after the Phase 1 optimisation work, open a costed proposal for option C. Author all new 3D source assets in Blender so they stay usable by either engine. This is decision D2 and needs Charlie's approval.

## 10. Roadmap

Phases follow dependencies, not the order in the brief: authority, measurement and asset pipeline come first because every later task depends on them. Each phase lists its exit criteria; the backlog lists the tasks.

| Phase | Theme | Exit criteria (all must hold) |
| --- | --- | --- |
| **0 — Foundations** (2–3 weeks) | Authority, measurement, safety nets | D1–D4 decided and recorded; README and governing docs say the web game is production; PR #1 merged or the production branch formally named; `THIRD_PARTY_NOTICES.md` covers every shipped asset; Playwright smoke test (title → world → one swing → save → reload) runs in CI on every PR; performance HUD and `__veyr.perf()` recorded on at least two real phones; budgets table filled with real baselines |
| **1 — Rendering and asset foundation** (6–8 weeks) | Make the world light correctly and cheaply | IBL, PBR world materials, CSM, Medium post, splat terrain, grass in all outdoor zones, LODs and culling on; Hearthfen inside the phone Medium budget on the reference Android; KTX2 pipeline live; asset licence check in CI; before/after screenshot set for all 13 harness views |
| **2 — Character, animation and combat** (8–10 weeks) | Make fighting feel weighty | Shared humanoid rig with blended locomotion; swept hit detection; 3 weapon movesets; poise and stagger; directional reactions; Cookie and Boe re-presented with intros and new effects; `Game.ts` < 2,000 lines; harness fights Boe, Finlay, Cookie and the Grave King to the kill |
| **3 — Interface** (4–6 weeks, can overlap Phase 2) | Premium UI on phone, pad and desktop | Design system shipped; every screen in §7 redone; controller can reach every control; touch layout editor; accessibility checklist passed; screenshots at 390x844, 844x390, 1280x720, 1920x1080 |
| **4 — World and content density** (8+ weeks) | Reward leaving the road | Modular building kit and rock/tree sets in every outdoor zone; one hidden place, one mini-boss, one puzzle, one landmark per zone; interiors lit to plan; weather in three zones; two world events |
| **5 — Multiplayer and stability** (4–6 weeks) | Better together, safe for strangers | Online Chapter II; shared boss scaling and revive; remote animation sync; server-side damage checks; soak test of 4 players for 60 min with no desync report |
| **6 — Production quality** (ongoing) | Prove it | Real-device test matrix passed; error reporting live; crash-free sessions ≥ 99%; performance budgets met on all tiers; release checklist used for every deploy |

## 11. Owner decisions needed

| ID | Decision | Options | Recommendation |
| --- | --- | --- | --- |
| D1 | Marks and Talents | (a) keep both as they are, (b) remove Talents, (c) evidence-gated Talents as "Disciplines" | (c), see C1 |
| D2 | Production platform | A / B / C in §9 | A now, re-evaluate after Phase 1 |
| D3 | Branches | (a) merge PR #1 to `main` and point Vercel production at `main`, (b) keep deploying from the Devin branch | (a): production should deploy from `main`; feature work goes through PRs with preview deployments |
| D4 | Character art direction | (a) stay with KayKit proportions and amend the art bible, (b) custom stylised-real base mesh | (b) for the player and named NPCs; KayKit acceptable for crowds until replaced |
| D5 | Art budget | £0 (CC0 + Blender + agent work only) / modest commissions / outsourced character team | Modest: commission the player base mesh, one rig, and the four boss models; everything else from Blender, CC0 and procedural |
| D6 | Device purchases | Buy/borrow the reference devices in §8.3 | Yes; without them no performance claim can be made |
| D7 | Error reporting service | Sentry (free tier) / self-hosted / none | Sentry free tier with no personal data, opt-out in Settings |

## 12. What the player will notice, phase by phase

- **Phase 0:** nothing visible, except fewer regressions.
- **Phase 1:** light that wraps around objects, shiny wet stone and dull wood that look different, mid-distance shadows, meadows everywhere, smoother play on phones.
- **Phase 2:** a character who looks like a person, sword swings that connect where the blade is, foes that reel, bosses that make an entrance.
- **Phase 3:** menus that feel like a premium game, a pad that works everywhere, touch controls placed where your thumbs are.
- **Phase 4:** a reason to leave the road in every zone.
- **Phase 5:** things you can only do with a friend.
- **Phase 6:** it just works.
