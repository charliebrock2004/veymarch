# Asset and graphics pipeline

Written 29 November 2026 against `eb6ca56`; marker section revised the same day. Builds on `ART_DIRECTION_BIBLE.md` (authority for look) and `Docs/VISUAL_AUDIT.md` (22 Nov; partly superseded, see the plan §3). Task IDs refer to `Docs/programme/TRANSFORMATION_BACKLOG.md`.

## 1. Direction

**Stylised-real** (art bible §3, DECIDED): real proportions simplified in the mid frequencies, macro wear, painted-photo hybrid textures. Lighting language from VISUAL_AUDIT's "Painted Dusk": a warm key, a cool fill, nothing lit by ambient alone, one signature colour per zone. Absurdity is a material fact (a collar bell, a music box), not a cartoon overlay.

What changes from today: the world moves from procedural primitives with Lambert shading and canvas noise to **authored modular kits with PBR materials, image-based light and compressed textures**, while keeping the procedural *placement* that makes the zones cheap to build.

## 2. Rendering architecture (target)

| Layer | Low (phone) | Medium (phone) | High (desktop/laptop) | Ultra (desktop) |
| --- | --- | --- | --- | --- |
| Materials | `MeshStandardMaterial` + painted chunk; no normal maps on props | + normal maps on heroes | + normal and packed ORM on all | same |
| Environment light | PMREM cube 32 px, updated per zone | 64 px, per hour | 128 px, per hour | 256 px |
| Shadows | Blob under actors, no sun shadow | CSM 2 cascades, 1024 | CSM 3 cascades, 2048 | CSM 4, 4096 |
| AO | Baked vertex AO on the kit | Baked | Baked + GTAO/N8AO half res | full res |
| Post | Grade folded into output | Grade + half-res bloom | Grade, bloom, AO, SMAA or MSAA | + DoF in dialogue and shots |
| Fog | Height fog | + in-scatter colour | + light shafts | same |
| Grass | None or sparse cards | Ring 25 m | Ring 45 m | 60 m |
| Draw distance | 100 m + impostors | 150 m | 200 m | 260 m |
| Pixel ratio cap | 1 | 1.5 | 2 | device |

Material standard: one lit shader (standard + painted chunk), one foliage (alpha-tested, wind), one water (existing), one VFX (additive/soft particles). Hero bosses may add one more (art bible §27).

## 3. Asset strategy: what to get from where

| Asset class | Best route | Why | Budget (art bible §27) |
| --- | --- | --- | --- |
| Player base mesh, two body types | **Commission** (one character artist) or Blender by a skilled modeller | Highest visibility asset; must match the bible's proportions | 12–18 k tris, 1–2 k texture |
| Shared humanoid rig and core clip set | Commission rig; clips from KayKit CC0 retargeted, plus Mixamo baked where gaps exist; a few hero attacks hand-keyed | Rig quality sets animation quality | — |
| Modular armour per slot | Blender, from the base mesh (artist or agent-assisted) | Must skin to the rig | 2–5 k per piece |
| Named NPCs (Tanic, Abbess Renn, villagers) | Base mesh + heads, clothing kit | Variety from parts | 6–8 k |
| Foe families (goblin, wolf, undead, drowned, toy) | Commission or Blender; adapt KayKit/Quaternius as interim | Reused across zones | 3–12 k |
| Bosses (Cookie, Boe, Finlay, Grave King) | **Commission** | Unique silhouettes and phase changes | 15–25 k, 2 k texture |
| Building kit, trim sheets | **Blender** (procedural modelling with geometry nodes is fine) | Reused everywhere; style-defining | pieces 0.5–2 k |
| Rocks, cliffs | Blender sculpt + decimate, or CC0 scans re-textured to the palette | — | 0.3–1 k |
| Trees, plants | Blender with cards; CC0 bases acceptable | — | 1–2 k + card |
| Props | Blender, CC0 kits (KayKit, Kenney) re-materialed to the palette | — | 0.2–1 k |
| Terrain splat textures | ambientCG / Poly Haven CC0, colour-graded to the palette, packed | — | 1 k (phone), 2 k |
| Skies | Keep procedural sky; Poly Haven HDRIs only for testing | Procedural sky drives time of day | — |
| Icons, item cards, zone paintings, key art | AI-assisted concept + paint-over, provenance recorded | Already the strongest asset type | WebP |
| Sound effects | Freesound CC0/CC-BY + recorded foley; keep synthesised UI and ambience | — | Ogg/Opus |
| Music | Keep procedural themes; commission 3–5 hero tracks (title, Hearthfen, boss) later | — | Opus streaming |
| Voice | Short barks pre-generated to audio at build time (GAME_DIRECTION) | No runtime cost | — |

**Do not mix unrelated packs.** Every bought or CC0 asset is re-materialed to the palette (art bible §4) and the material standard before it ships. If an asset cannot be made to match, it does not ship.

**AI-assisted assets.** Allowed for concept art, icons, item cards, texture bases and voice barks, with the tool and date recorded in the asset register. Not used for final rigged characters or final animation without a person cleaning them up: the topology and weights from current generators are not game-ready.

## 4. Pipeline steps

1. **Source** in Blender, saved under `art/source/<category>/<name>.blend` (in Git LFS or an external store if the owner prefers; never in `web/public`).
2. **Naming** follows art bible §28 for meshes; code ids follow the architecture (`wpn_cookie_blade`) as recorded in KNOWN_ISSUES NAME-1.
3. **Export** glTF 2.0 binary, +Y up, metres, one root, applied transforms, skins on the shared skeleton, animations as named actions.
4. **Optimise** with `tools/assets/import.mjs` (A-11): `gltf-transform` dedupe → prune → weld → simplify for LOD1 → meshopt → textures to KTX2 (ETC1S for colour, UASTC for normal maps) → resample animations.
5. **Check**: triangle count and texture size against budget; bounds; skeleton bone names match the spec; licence row exists. The script fails if any check fails.
6. **Ship** to `web/public/models/<category>/`, load through `engine/models.ts` with `KTX2Loader` and the Meshopt decoder already present.
7. **Register** in `Docs/art/ASSET_REGISTER.csv` and `THIRD_PARTY_NOTICES.md` if third-party.

## 5. Animation pipeline

- One shared humanoid skeleton (A-01). Clip names keep the KayKit names the code already uses (`1H_Melee_Attack_Chop`, `Hit_A`, `Death_A`, …) so `mobs.ts` and `ModelActor` keep working.
- Clip **markers** (`windup_end`, `active` start and end, `cancel_from`) live in a sidecar `clips.json` next to each model. glTF has no standard animation-event field, and Blender's glTF exporter does not export action pose markers, so `tools/assets/export_markers.py` reads the pose markers in Blender and writes the JSON. For existing KayKit clips the file is written by hand once. Gameplay reads timings through one accessor with today's hard-coded values as a fallback (N-02), so animators change feel without code.
- Runtime: a small animation layer in `engine/anim/` with a locomotion blend space (1D by speed, 2D under lock), an action slot with cross-fades, an upper-body additive slot, foot IK (N-01..N-05).
- Root motion is **not** used for player movement (the controller and server speed checks depend on code-driven motion); attacks may add a scripted lunge curve read from markers.

## 6. Environment production

Per zone, in order: blockout from the existing builder (keep), replace primitives with kit pieces, splat terrain, grass ring, hero landmark, light plan, dressing pass (art bible "dense, not cluttered": every path has a grave, a pack, a visible tower), weather preset, horizon impostor. Each zone gets the 13-view screenshot set before and after.

Region identity (art bible §9 and VISUAL_AUDIT palette): honey green Hearthfen, wheat gold Kingdom, cold teal Mire, rain grey Keep, ash rose Wasteland, corpse green Citadel.

## 7. Effects

Pooled, tier-scaled, written in the existing `engine/particles.ts` and `engine/fx.ts` unless three.quarks proves necessary. Every effect lists its Low version (art bible §26: on Low, mesh tells and few particles; the boss tell must survive). Surface types for impacts come from a material tag on colliders.

## 8. Audio

Keep the synthesised system (it is small and loads instantly). Add recorded foley for footsteps by surface, weapon impacts by surface and armour rustle, mixed through the existing reverb. Music stays procedural with layered combat stems; commission hero tracks only after Phase 2. All audio files Opus in WebM or Ogg, ≤ 96 kbps, streamed.

## 9. Highest-return assets, in order

1. Player base mesh, rig and locomotion/attack clips (seen 100% of the time).
2. Building kit and trim sheets (seen in every zone).
3. Splat terrain layers and grass (seen in every outdoor frame).
4. Rock, cliff and tree sets.
5. Wolf and goblin hero meshes (the most-fought foes).
6. Cookie and Boe boss models (first two bosses most players reach).
7. Painted item icons and item cards.
8. Finlay and Grave King models.

## 10. Measured starting point (for comparison after Phase 1)

| Metric | Value at `eb6ca56` | Source |
| --- | --- | --- |
| Lambert / Phong / Standard / Basic material constructions in `web/src` | 71 / 16 / 21 / 30 | grep |
| glTF files shipped | 14, 4.5 MB | `web/public/models` |
| Image textures on the world | 0 (canvas-generated) | `engine/textures.ts` |
| LOD objects | 0 | grep |
| Compressed textures | 0 | grep |
| IBL | none | grep |
| Hearthfen at Low (headless counts) | ~250 draw calls, ~740 k triangles | OVERHAUL_NOTES |

## 11. Assets required by the gameplay design (third audit)

Only what `GAMEPLAY_EXPERIENCE_AND_CAMPAIGN_DESIGN.md` needs. Each is listed with the cheapest acceptable route. Placeholder art is allowed while mechanics are built; final art follows the boss sheets once approved (D5 revised).

| Asset | Needed by | Route | Notes |
| --- | --- | --- | --- |
| Grave King arena: six court niches, two ghost braziers, the dais, the bone ward | BS-01 | Blender kit pieces, reusing the Citadel's materials | Breakable braziers need a broken state |
| Courtiers | BS-01 | KayKit skeleton variants with crown/robe attachments | Shared rig and clips |
| The Grave King's own model, sceptre, Grave Blade | BS-01 | Commission after the sheet is approved; KayKit skeleton warrior as placeholder (today) | Bible: "takes roll", not a reskinned Finlay |
| Toy soldiers, music-box stalls, breakable nursery blocks | RG-01, BS-02 | Blender (low-poly, palette toy red) | Toy Aggro needs an awake/asleep pose |
| Weapons for every family per tier (≈ 10 new models) | EC-02 | Blender from a shared trim sheet; tier by material, not by new silhouette | Silhouette per family; material per tier |
| Reforged uniques | EC-03 | Material variants of each unique (metal tint, emissive) | No new meshes |
| Hunt elites (nine) | EX-02 | Existing foe meshes + a named attachment, scars and tint | Each needs one readable silhouette change |
| The Ossuary Deep floors and the Wardens' Rest | EG-02 | Existing interior kits re-lit and re-dressed | No new kit |
| Epilogue dressing in Hearthfen (bell banners, trophy plaques, Boe's bed) | CP-01 | Props from the building kit | — |
| Vault and drop ledge markers | GX-01 | Kit trim pieces | Readable at phone size |
| Co-op pings and mechanic icons | CO-07 | SVG in the UI icon set | Shape-coded, not colour-only |
| Status effect visuals: rot, burn, dread | RG-03, RG-04 | Particle + material tint | Low-tier variants required |
