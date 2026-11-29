# Veyrmarch: AAA-ambition quality upgrade plan

Written 29 November 2026; **revised the same day after the owner's review** (multiplayer audit, co-op difficulty, roadmap order, technical corrections; corrections in §13, change log in §14). Audited build: branch `devin/veyrmarch-overhaul`, commit `eb6ca56`, the build serving https://veyrmarch.vercel.app.

Companion documents:

| Document | What it holds |
| --- | --- |
| `Docs/programme/DEVIN_TRANSFORMATION_MANDATE.md` | The instructions to hand to Devin |
| `Docs/programme/TRANSFORMATION_BACKLOG.md` | Every task with an ID, priority, dependencies, effort, acceptance and tests (deliverable 5) |
| `Docs/art/ASSET_AND_GRAPHICS_PIPELINE.md` | Rendering, 3D assets, animation, textures, audio |
| `Docs/programme/REUSABLE_CODE_RESEARCH.md` | OpenWiki status, open-source code, asset sources, licences |
| `Docs/design/MULTIPLAYER_AND_COOP_DIFFICULTY_DESIGN.md` | Multiplayer audit, authority and security design, Chapter II online, co-op challenge, rewards, revive, sync, progression |
| `Docs/programme/MULTIPLAYER_TEST_SPECIFICATION.md` | Multiplayer test layers, 26 scenarios, security assertions, soak test |
| `Docs/programme/GAMEPLAY_QUALITY_AUDIT.md` | Third audit: every system classified, pacing and economy from data, what to keep, cut, build |
| `Docs/design/GAMEPLAY_EXPERIENCE_AND_CAMPAIGN_DESIGN.md` | The player journey from first launch to endgame; combat, enemies, bosses, regions, ending |
| `Docs/design/QUEST_NARRATIVE_AND_PROGRESSION_MAP.md` | Quests, flags, NPC arcs, progression, equipment, economy, resources, save migration |
| `Docs/programme/END_TO_END_PLAYTHROUGH_TEST_SPECIFICATION.md` | Solo, two- and four-player campaign tests, mixed progression, failure recovery, human playtests |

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

### Multiplayer (backlog Workstream MP) — see §6A

## 6A. Multiplayer and co-op

The owner has made multiplayer a priority: co-op must be harder, not easier, than solo, and four players should have to cooperate to win. The full design is in `Docs/design/MULTIPLAYER_AND_COOP_DIFFICULTY_DESIGN.md`. This section is the summary that governs the roadmap.

### 6A.1 What works today (code reading of `eb6ca56`; no multi-client session was run)

Private invite-code worlds of up to four players; characters and inventories held on the server; shared, server-priced boss health with one-time rewards and protected uniques; shared world gates; door-checked zone changes; server-checked gathering, crafting, shops and quests; zone runners with takeover; remote players that replay whole actions with weapon and armour. Chapter I plays online. **Chapter II is shut online** (`CHAPTER2_ONLINE = false`) because the live database was never migrated to the current seed, which already contains the Chapter II content.

### 6A.2 What is wrong

| Problem | Effect | Fix (design §) |
| --- | --- | --- |
| Peer events trusted: `hit` damage, `parry`, `revive`, `hurt`, hazards, flags, runner claims | A modified client can kill foes, stun-lock bosses, revive anyone, hurt friends, or take over a zone | Receiver rules, sequence numbers, server runner lease, private authenticated channels (§2.3 Stage A) |
| `vm_loot` pays the first member near a spawn, whether or not the foe died or they fought | Free loot farming; partners get no XP or loot | Engagements, server-checked kills, personal rewards (§2.3 Stage B, §5) |
| Boss health scale 0.6–0.65 | Four players kill a boss in 70% of the solo time; bosses split their attacks, so each player takes about a quarter of the damage | Encounter system with the owner's curve (2.0/3.1/4.3), damage multipliers, threat, multi-target and arena attacks, poise, adds, revive pool (§4) |
| Unlimited wakes back into a running boss fight | A party cannot wipe | Downed state, bleed-out, encounter rules (§4.7, §6) |
| Revive is a free 0.9 s action with no server check | No risk, no cost | Server-validated 3–4 s revive with interruption, cooldown and pool (§6) |
| Codex (Marks, Talents, bestiary) only in the browser | Progress does not follow the character to another device; finds, mining walls, naming, bounties are solo-only | Server codex, online versions of those systems (§8) |
| Realtime: public channel; about N² × rate messages per world against a **project-wide** 100/s Free quota | One busy four-player world uses most of the project budget | Per-zone topics, send on change, urgent action starts, rate controller; plan decision D9 (§7) |

### 6A.3 Authority stages

- **Stage A + B (required for the private-world release):** keep Supabase Realtime and Postgres. Make the channel private and authenticated, bind senders to sessions, give runners a server lease, and move every persistent outcome to validated RPCs: kills, rewards, revives, boss parries and HP persistence.
- **Stage C (required before public matchmaking):** an authoritative room host per world, after a costed comparison (task MP-30S, decision D10).

### 6A.4 Production-ready definition

The backlog's **MP release gate** is the definition: Stage A + B, Chapter II online, fair rewards, server revive, the encounter system with measured balance, smooth recoverable sync within quota, every Gate scenario in the test specification, and an accepted 60-minute soak. Four browser windows joining a room is not evidence of readiness.

## 6B. Gameplay, campaign and endgame (third audit)

The third audit (`GAMEPLAY_QUALITY_AUDIT.md`) found that the game's foundations are better than its whole.

**What works:**

- the tone;
- fair, readable combat;
- three distinct bosses;
- Marks;
- NPC reactivity;
- the server rules.

**What holds it back:**

- the last boss of the available campaign (the Grave King) is Finlay's duel recoloured, and the ending shows Finlay's text;
- one moveset for every weapon, and a single-instant hit test;
- no through-line story;
- errand side quests and hard level gates that force grinding;
- uniques obsolete on arrival, and picks that open nothing;
- zones without their own mechanic;
- nothing after the ending;
- co-op that asks for no teamwork.

The design (`GAMEPLAY_EXPERIENCE_AND_CAMPAIGN_DESIGN.md`):

- turns the nine zones into four acts and an epilogue;
- rebuilds the opening (3 taps to control, a cold open that teaches by play);
- gives every weapon family its own moveset;
- assigns enemy roles;
- writes a sheet for each boss and rebuilds the Grave King to the bible;
- gives each region one signature mechanic and three exceptional places instead of a checklist;
- adds reforging so uniques stay relevant, crown sinks, and an ending and epilogue;
- adds an endgame built from rematches, hunts, a dungeon, mastery and hard modes.

Canon additions are separate proposals (P1–P5) for the owner.

**Priority rule.** Gameplay foundations come before content: swept hits, movesets and poise are built first. The Grave King rebuild and the ending are P0 because they are the end of the game players can reach today.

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

`Game.ts` is one 5,377-line closure. Extract systems as they are next touched, behind small interfaces. **Net glue goes first**, because the multiplayer workstream changes it most; then combat resolution, lock-on, player controller, camera, lighting/time of day, codex/marks, shops/dialogue. Each extraction is its own PR with no behaviour change and a Playwright harness run before and after (backlog T-01..T-08).

A line count is not an architecture target. Success means:

- each system has a typed interface and explicit dependencies;
- game logic can be tested in Node without three.js or React (the pattern The Lost Storm uses);
- rendering reads state and does not own it;
- no new feature lands in `Game.ts` once its system exists.

`Game.ts` length is tracked only as a symptom.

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
| Frame time (30 fps cap on phones, 60 on desktop) | p50 ≤ 30 ms, **p95 ≤ 33.3 ms**, p99 ≤ 50 ms; < 1% of frames over 50 ms | same | p50 ≤ 14 ms, **p95 ≤ 16.7 ms**, p99 ≤ 25 ms |
| Draw calls per view | ≤ 120 | ≤ 180 | ≤ 400 |
| Triangles per view | ≤ 250 k | ≤ 450 k | ≤ 1.5 M |
| Texture memory | ≤ 96 MB | ≤ 160 MB | ≤ 512 MB |
| JS heap after 30 min | ≤ 250 MB, no growth > 10% | ≤ 300 MB | ≤ 600 MB |
| Download before title is interactive | ≤ 600 kB gzip | same | same |
| First playable (4G, cold cache) | ≤ 20 s | ≤ 20 s | ≤ 10 s |
| Zone switch | ≤ 3 s | ≤ 3 s | ≤ 1.5 s |
| Thermal | 20 min play without the auto-downgrade dropping a tier | — | — |

A frame budget only means "holds 30 fps" if the 95th-percentile frame fits in 33.3 ms. The first version of this table allowed 40 ms at p95, which is 25 fps; that is corrected above. On phones the game caps at 30 fps; on desktop it aims at 60.

Today Hearthfen at Low draws ~250 calls and ~740 k triangles in the headless harness: about double the phone budget. Headless numbers are counts (valid), not times (invalid). Times come only from real devices (backlog P0-09).

**Loading.** Online play needs only the UI shell and the game chunk (~455 kB gzip together). Single player also needs PGlite (3.4 MB gzip wasm plus a 6.3 MB data file), which explains most of the 46 s title-to-play time in the headless run. Measure each step on a phone before changing anything; candidates are:

- prefetch PGlite while the title screen is idle;
- cache it in the service worker (already present);
- show progress per step;
- cut the six taps to a new solo character down to two.

**Real-device testing.**

| Item | Rule |
| --- | --- |
| Reference set | An iPhone 12-class phone in Safari, a current iPhone, a mid-range 2023 Android in Chrome, an integrated-GPU laptop, a discrete-GPU desktop |
| Each run records | Device model, OS and browser versions, tier, room temperature, battery state, and a 60 s `perfLog` |
| Thermal runs | 20 minutes continuous play on each phone, unplugged |
| Remote device farms | Optional only (they cannot show thermal behaviour). The owner's own phones are the primary evidence |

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

Revised after the owner's review. Phases follow dependencies; **multiplayer is a workstream from Phase 0 onwards**, not a late phase. Each phase lists its exit criteria; the backlog lists the tasks.

| Phase / workstream | Theme | Exit criteria (all must hold) |
| --- | --- | --- |
| **0 — Foundations** (2–3 weeks) | Authority, measurement, safety nets | D1–D4, D8, D9, D11–D14 decided and recorded; README and governing docs say the web game is production; PR #1 has a green CI run and harness evidence on its head (P0-03a), is merged, and production deploys from `main` with identical output (P0-03b); `THIRD_PARTY_NOTICES.md` covers every shipped asset; smoke test in CI; performance HUD recorded on at least two real phones; budgets table filled with real baselines; **MP-T0..T3 done and the multiplayer baseline report filed** |
| **MP — Multiplayer workstream** (starts in Phase 0; release gate targeted at the end of Phase 2, about 12–16 weeks) | Secure, fair, harder-together co-op | The **MP release gate** in the backlog: Stage A + B security, Chapter II online, personal rewards, server revive, encounter scaling with measured balance, sync within quota, all Gate scenarios, accepted soak |
| **G — Gameplay workstream** (starts in Phase 0; runs to the end) | A coherent campaign that plays well | G0 quick fixes and save fixtures first; combat foundations before new content; Grave King rebuild and ending; regions, quests, economy, endgame; the backlog's **game-complete gate** |
| **1 — Rendering and asset foundation** (6–8 weeks) | Make the world light correctly and cheaply | IBL, PBR world materials, CSM, Medium post, splat terrain, grass in all outdoor zones, LODs and culling on; Hearthfen inside the phone Medium budget on the reference Android; KTX2 pipeline live; asset licence check in CI; before/after screenshot set for all 13 harness views |
| **2 — Character, animation and combat** (8–10 weeks) | Make fighting feel weighty | Shared humanoid rig with blended locomotion; swept hit detection; 3 weapon movesets; poise and stagger (shared with MP-32); directional reactions; Cookie and Boe re-presented with intros and co-op mechanics (MP-33); extracted systems meet the §8.1 criteria; harness fights all four bosses to the kill solo and with four bots |
| **3 — Interface** (4–6 weeks, can overlap Phase 2) | Premium UI on phone, pad and desktop | Design system shipped; every screen in §7 redone, including party frame, downed and revive UI; controller can reach every control; touch layout editor; accessibility checklist passed; screenshots at 390x844, 844x390, 1280x720, 1920x1080 |
| **4 — World and content density** (8+ weeks) | Reward leaving the road | Modular building kit and rock/tree sets in every outdoor zone; one hidden place, one mini-boss, one puzzle, one landmark per zone, all working online; interiors lit to plan; weather in three zones; two world events that scale with the party |
| **5 — Co-op content and Stage C study** (6+ weeks) | Things you can only do together | Co-op doors, the Long Night, the Twin Wardens, roles from Marks; Stage C cost study delivered; public matchmaking only if the owner approves Stage C and its tests pass |
| **6 — Production quality** (ongoing) | Prove it | Real-device test matrix passed; error reporting live; crash-free sessions ≥ 99%; performance budgets met on all tiers; multiplayer nightly suite green; release checklist used for every deploy |

**Workstream G (gameplay)** runs alongside rendering from Phase 0. Its tasks are in the backlog (G0–G8), and its gate is the backlog's **game-complete gate**.

**The exact order Devin works in:**

1. **Weeks 1–2 (no owner input needed).**
   - **Safety nets:** P0-04 to P0-08, P0-11 to P0-13.
   - **Baselines:**
     - MP-T0, MP-T1, MP-T3;
     - E2E-01 and **E2E-02 (capture save fixtures from today's build before any gameplay change)**;
     - E2E-03 (bot campaign baseline).
   - **Quick fixes:** CP-02 (ending text), CP-06 (NPC names), CP-08 (soft level gates), EC-01 (iron pick).
2. **Weeks 2–3.**
   - P0-03a then P0-03b/c: merge PR #1 **only with green CI on its head, harness evidence and owner approval**.
   - MP-01 to MP-03 (receiver rules, sequence numbers, runner lease).
   - MP-10a (live database inventory, read-only, owner-assisted).
3. **Weeks 3–8.**
   - **Foundations:** T-01 (net glue), T-02 (combat extraction), then K-01/N-02 (swept hits), K-02 (movesets), K-03 (poise), N-01 (locomotion).
   - **Rendering in parallel:** G-01 (IBL) and G-02 (materials).
   - **Multiplayer:** MP-04 to MP-08 (Stage A + B), MP-10b–e (Chapter II rehearsal), MP-11 to MP-15 (rewards, revive, quest credit).
4. **Weeks 8–14.**
   - **Bosses:** BS-01 (Grave King rebuild), then CP-01 (ending and epilogue).
   - **Encounters:** MP-30 to MP-34 (encounter system and co-op mechanics, sharing poise with K-03).
   - **Enemies:** EN-01, EN-02.
   - **Opening:** CP-09 and CP-10.
   - **Co-op campaign:** CO-01 to CO-06.
   - **Chapter II online:** MP-10f (production rollout) once the owner approves.
5. **Weeks 14–22.**
   - **Campaign content:** CP-03 to CP-05 (quest rewrites with save mapping, side stories), RG-01 to RG-04 (regional mechanics), EX-01 (exceptional places), EC-02 to EC-06 (equipment, reforging, sinks, Disciplines).
   - **Boss upgrades:** BS-02 to BS-05.
   - **Interface:** the Phase 3 UI screens.
   - **Multiplayer release:** MP-50/51 (balance with humans), MP-20 to MP-24 (sync), then the MP-T5 soak → **multiplayer release gate**.
6. **Weeks 22+.**
   - **Endgame:** EG-01 to EG-05, EX-02, EX-03.
   - **Rendering and art** as the asset pipeline delivers.
   - **Tests:** E2E-05 to E2E-09, then human full runs → **game-complete gate**.

The week numbers assume one autonomous agent plus owner availability for decisions and playtests. Art commissions run in parallel and gate only the A-* tasks.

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
| D8 | Realtime identity | (a) Supabase anonymous sign-in linked to device keys, (b) custom JWT minted by an Edge Function after `vm_auth`, (c) stay public | (a) if anonymous sign-ins fit the plan's auth limits; otherwise (b). Not (c) |
| D9 | Supabase plan and test project | Free (100 messages/s per project) / Pro (500/s) | A separate free test project now; move production to Pro before inviting more than one simultaneous four-player world |
| D10 | Stage C authoritative host | Durable Objects / Node service (Fly, Render) / none yet | None yet; decide after MP-30S with measured cost; required before public matchmaking |
| D11 | Co-op difficulty and reward numbers | Approve the starting proposal (hp 1.0/2.0/3.1/4.3, damage 1.0/1.10/1.20/1.30, XP split 1.0/1.6/2.1/2.6) for implementation, final values after playtest | Approve as starting data |
| D12 | Revive rules | Design §6 table, or variations | Approve the table; tune after playtest |
| D13 | HP persistence | Stop saving HP from the client and start each session at full health | Approve |
| D14 | Chapter II online scope | (a) wait for naming the dead online, (b) ship without it and add later | (b) if MP-10d slips past two weeks |

## 11A. Risks and dependencies

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Live database differs from the repository's assumptions | Medium | High (failed migration) | Read-only inventory first (MP-10a); live-schema fixture; test project rehearsal; backup; capability flag for rollback |
| Realtime quota hit with several worlds | High on Free | Disconnects for everyone | Rate controller, per-zone topics, D9 |
| Supabase Auth migration breaks existing device keys | Medium | High (players lose access) | Link, never re-key; fixture test with old keys; staged rollout |
| Co-op mechanics make solo worse by accident | Medium | High | Every mechanic gated on `n_locked ≥ 2`; MPT-26 bit-identical solo test |
| Four SwiftShader browsers too slow for CI | High | Medium | Render-light test mode; split scenarios; nightly rather than per-PR for long ones |
| Balance needs real players | Certain | Medium | Owner's sessions with friends (MP-51); numbers are data |
| PR #1 merged without evidence | Low after P0-03a | High | Green CI + harness on the PR head; recorded rollback deployment |
| Art budget not approved | Medium | High for Phase 2 | Specs and pipeline ready; KayKit fallback |
| No reference phones | Medium | High | D6; no performance claim without them |
| Quest rewrites strand in-progress saves | Medium | High | E2E-02 fixtures captured before any change; mapping tables; E2E Test B on every PR |
| Combat rebuild makes the game worse before it gets better | Medium | High | Movesets behind a feature flag until human feel tests pass; old moveset kept as fallback |
| Canon proposals rejected late | Low | Medium | All canon additions isolated in data and dialogue; BS-01 does not depend on P2 |
| Scope: too much content | High | High | The game-complete gate is the scope; anything not on it waits |

**Dependency chain (critical path).** D8/D9 → MP-T2 → MP-04. MP-T0 → MP-01..03 → MP-11/12 → MP-30 → MP-31..34 → MP-50/51 → MP-T5 → multiplayer release. MP-10a → MP-10b..e → MP-10f (Chapter II online). P0-06/07 → P0-03a → P0-03b → every later PR.

## 11B. Decisions re-audited (third review)

Earlier recommendations were not carried forward automatically.

| ID | Earlier recommendation | Verdict now | Reason |
| --- | --- | --- | --- |
| D1 | Evidence-gated Disciplines | **Keep** | Bible §10 allows points from levels; Marks stay the identity layer (quest map §5) |
| D2 | Web is production; freeze Unity; re-evaluate after Phase 1 | **Keep** | No new evidence; nothing in the gameplay plan needs a new engine (campaign §12) |
| D3 | Merge PR #1, production from `main` | **Keep, with conditions** | Only after P0-03a evidence and the owner's explicit approval; nothing in this planning changes branches |
| D5 | Modest commissions (player mesh, rig, four bosses) | **Revise** | Commission the player base mesh and rig first. Commission boss models only after their redesign sheets (§7 of the campaign design) are approved and their mechanics are playable with placeholder art, so art matches the final fights |
| D8 | Anonymous sign-in or minted JWT | **Revise to "spike first"** | Run MP-04 as a spike that tests anonymous-sign-in limits, private channels and database-sent broadcast (MP design §2.3 A6) before choosing |
| D9 | Free test project now; Pro before more than one simultaneous four-player world | **Keep** | — |
| D10 | No host yet; required for public matchmaking | **Keep, strengthened** | Stage C is also the only route to authoritative player health and honest foe simulation (MP design §2.0) |
| D11 | Approve 2.0/3.1/4.3 health and 1.10–1.30 damage as starting data | **Revise** | Approve as starting data, but test **two** configurations in MP-51: the proposal, and a lower-health one (1.8/2.6/3.4) that relies on mechanics and threat. Choose by the metric bands, not by health bars |
| D12 | Revive rules table | **Keep** | — |
| D13 | Reset HP to full at each session | **Replace** | Bounded persistence (MP design §2.3 B). Full reset was a gameplay compromise, not authority |
| D14 | Ship Chapter II online without naming if it slips | **Revise** | The rebuilt Grave King uses naming, so naming online (MP-10d) becomes required for Act IV online. Chapter II can still ship first with the current boss, behind the capability flag |
| **D15** | — | **New** | Finlay vs Finster (audit K1). Recommend P1: Finlay *is* Finster; he walks into the Tear at the Keep |
| **D16** | — | **New** | Accept the shipped campaign order (Boe on the critical path, no Black Knight or Mire Mother) and fold the Black Knight's oath into a Keep side story (audit K2) |
| **D17** | — | **New** | Approve the ending/epilogue (campaign §8) and opt-in anonymous telemetry (audit §9) |
| **D18** | — | **New** | Canon proposals P2–P5 (the Unmarked's name on the roll, Boe sleeps, Tanic's reveals, the Wardens' Rest) |
| **D19** | — | **New** | Cuts and simplifications (audit §8): bounties → Hunts, errands cut, Iron Pick off sale, no free jump, three status effects only |

**Unchanged constraints.**

- Keep production stable.
- Do not change the production database except through the approved MP-10f rollout.
- Do not load-test with real players.
- Do not enable Chapter II online before the inventory and the rehearsal.
- Do not describe multiplayer as verified until a live session has been run and reported.

## 12. What the player will notice, phase by phase

- **Phase 0:** nothing visible, except fewer regressions.
- **Phase 1:** light that wraps around objects, shiny wet stone and dull wood that look different, mid-distance shadows, meadows everywhere, smoother play on phones.
- **Phase 2:** a character who looks like a person, sword swings that connect where the blade is, foes that reel, bosses that make an entrance.
- **Phase 3:** menus that feel like a premium game, a pad that works everywhere, touch controls placed where your thumbs are.
- **Phase 4:** a reason to leave the road in every zone.
- **Multiplayer workstream:** friends can finish the whole game together, bosses fight back harder when four arrive, rescuing a friend is a tense moment, everyone is rewarded for helping.
- **Phase 5:** things you can only do with a friend.
- **Phase 6:** it just works.

## 13. Technical corrections in this revision

| Topic | First version | Corrected |
| --- | --- | --- |
| Frame-time targets | "30 fps, p95 < 40 ms" (inconsistent: 40 ms is 25 fps) | p95 ≤ 33.3 ms for 30 fps; p95 ≤ 16.7 ms for 60 fps (§8.3) |
| PR #1 | "Merge PR #1" as one step | Evidence first (green CI on the head, harness logs, rollback id), then fast-forward merge, then the owner switches the production branch, then branch protection (P0-03a/b/c) |
| CI | Not examined in detail | Pushes to `devin/**` do not trigger CI (only PR events do, and their results are unrecorded); push triggers added (P0-07); multiplayer suites wired (MP-T4) |
| Animated model culling | "Expand bounds by 30%" | Precomputed per-template bounds from sampled clip poses (P0-12) |
| Animation markers | "Markers in clip names or glTF extras" | Sidecar `clips.json` written by a Blender script; glTF has no standard event field (N-02, pipeline doc §5) |
| `Game.ts` < 2,000 lines | Treated as an architecture target | Replaced by interface and testability criteria (§8.1) |
| Asset licensing | KayKit and Quaternius noted | Also: generated art provenance, and the music, fonts and sounds in the same register; CI check blocks unregistered files (P0-04, P0-14) |
| Mobile loading | Budget only | Breakdown and candidate fixes; measurement first (§8.3) |
| Real-device testing | Device list | Matrix, recorded fields, thermal runs, farm caveat (§8.3) |
| Multiplayer | One paragraph, Phase 5 | Full design, test specification, workstream from Phase 0, release gate (§6A) |

## 14. Change log

- 29 Nov 2026: first version.
- 29 Nov 2026 (revision): §6A added; §8.1, §8.3, §10, §11 revised; §11A, §13 added.
- 29 Nov 2026 (third audit): §6B, §11B added; §10 order of work rewritten around Workstream G; risks extended; four new documents.
