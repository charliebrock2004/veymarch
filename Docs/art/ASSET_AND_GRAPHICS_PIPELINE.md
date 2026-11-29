# Veyrmarch graphics implementation specification

**V4, 29 November 2026.** Replaces the V1–V3 versions of this file (history in git). Built against production commit `eb6ca56`, re-verified today. Authority for look: `Docs/art/ART_DIRECTION_BIBLE.md`. This document turns that bible into implementation: visual identity per region and actor, the rendering architecture and its quality tiers, the animation system, effects, the asset briefs, and the benchmark that proves each step. Task IDs refer to `Docs/programme/TRANSFORMATION_BACKLOG.md` (V4).

**Labels used throughout.** *Measured* = observed in this repository on 29 November 2026, with the method stated. *Target* = a starting goal to validate. *Unverified* = assumed and must be measured by Devin.

## 0. Where the graphics stand (measured)

| Item | Value | Method |
| --- | --- | --- |
| Material constructions in `web/src` | `MeshLambertMaterial` 56, `MeshPhongMaterial` 15, `MeshStandardMaterial` 13, `MeshBasicMaterial` 24 | `grep "new THREE.Mesh…Material"` (V3 reported 71/16/21/30 because it counted every mention, not constructions) |
| Image-based lighting, LOD, KTX2 | None | grep for `PMREM`, `scene.environment`, `THREE.LOD`, `KTX2` |
| Skinned-model culling | Disabled on every glTF mesh (`frustumCulled = false` in `engine/models.ts`) | Code |
| Models | 14 GLB, 4.5 MB, Meshopt + quantisation, WebP texture on humanoids | `public/models` |
| KayKit humanoid rig | 41 joints: `root hips spine chest head`, `upperarm/lowerarm/wrist/hand/handslot .l/.r`, `upperleg/lowerleg/foot/toes .l/.r`, plus IK control bones | GLB JSON |
| KayKit knight | ≈ 6,650 triangles, 1 atlas texture, 18 clips (`Idle`, `Walking_A`, `Running_A`, `Dodge_Forward`, `Blocking`, `Hit_A`, `Death_A`, four 1H attacks, `2H_Melee_Attack_Chop`, …) | GLB JSON |
| Quaternius wolf | ≈ 1,960 triangles, 51 joints, 7 clips (`Walk`, `Gallop`, `Attack`, `Idle_HitReact_Left`, `Death`, …) | GLB JSON |
| Benchmark (Low, 1280×720, headless counts) | Hearthfen square 254 calls / 779k tris / 36 programs; forest edge 233 / 759k; Harrenvale 221 / 407k; Mire 164 / 222k; further views in `Docs/perf/BENCH_BASELINE_2026-11-29.md` | §8 procedure, run today |
| Benchmark (Medium, 1280×720) | Same calls and triangles as Low; **108 shader programs** (Low 36), rising to 127 after six zones. High and the other viewports were not completed under SwiftShader | `Docs/perf/BENCH_BASELINE_2026-11-29.md` |
| Zone memory | Textures rise from 292 to 785 and programs only grow across zone visits; no unload path exists | PERF-03 |
| Frame times | **Not measured.** Headless SwiftShader runs at 1–3 fps and says nothing about phones | — |

The two conflicting V3 figures are both right about different scenes. 254 calls / 779k triangles is the Hearthfen square at Low. 119 / 303k was the cold-open Kingsroad spawn. From now on only the named benchmark scenes in §8 are quoted.

## 1. Visual identity

### 1.1 The rule that makes Veyrmarch recognisable

**"Pale stone, dark timber, copper nails, wet moss, honey light, and one wrong thing."** This is the art bible's north star.

Every frame shows:

1. **A warm key light and a cool fill.** "Painted Dusk": key amber `#FFC890`, shadow violet-blue `#3A3050`.
2. **One readable silhouette in the foreground.** The player, a foe or a landmark.
3. **A landmark on the horizon** the player cannot reach yet.
4. **One "wrong" object that carries the region's story.** A toy, a collar bell, a drowned bell, a femur crown.

Surfaces are **stylised-real**:

- real proportions with simplified mid-frequencies;
- hand-painted albedo with photo-sourced roughness;
- macro wear (chips, soot, moss, wet edges), never pore detail.

The shared culture is the binding grammar: the same masonry, timber and copper fittings across regions, changed by **dressing and weather**, never by a new art style.

### 1.2 Global palette and material values

| Family | Albedo range (sRGB) | Roughness | Metal | Notes |
| --- | --- | --- | --- | --- |
| Pale stone | `#B8AE9C`–`#D9D0BE` | 0.75–0.9 | 0 | Moss in crevices by vertex mask |
| Dark timber | `#3B2A1E`–`#5A4330` | 0.7–0.85 | 0 | Grain in the normal map at 1k, end-grain on beams |
| Plaster / wattle | `#D8CBB2`–`#E8DFCB` | 0.9 | 0 | Soot gradient near roofs |
| Thatch | `#9A7A48`–`#B89A5E` | 0.95 | 0 | Alpha-card fringe |
| Slate | `#4A4C52`–`#5E626A` | 0.55 wet / 0.8 dry | 0 | Wet-map driven by weather |
| Copper fittings | `#B06A3A` (fresh), `#5E8A72` (verdigris) | 0.4 | 1.0 | Small, high-value accents |
| Iron / steel | `#5A5E64`–`#8A8F96` | 0.35–0.5 | 1.0 | Honed, never mirror (bible) |
| Black plate (Keep) | `#1C1D22` | 0.45 | 1.0 | Edge wear `#6A6E78` |
| Cloth | Region palette | 0.85–0.95 | 0 | — |
| Skin | Six tones from the creator | 0.55 | 0 | Subsurface faked with a warm rim term on High |

### 1.3 Region sheets

Each region: one signature colour, one material dressing, one weather, one landmark, and its horizon.

| Region (zone id) | Signature colour | Palette | Materials and dressing | Light | Weather | Architecture / silhouette | Wrong object and story props | Landmark (in region) | Horizon (next) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Hearthfen** (`over`, village) | Honey green `#9BAA5A` | Honey `#E8C27A`, moss `#5F7A3A`, plaster, red tiles `#A2533A` | Half-timber, thatch, wattle fences, smoke, laundry lines, beehives (Penn) | Warm, low sun mornings, shafts through smoke | Drizzle, pollen haze | Steep thatched roofs; the bell frame as the village silhouette | Toy soldiers left on doorsteps; the penguin rhyme chalked on a wall | The bell frame | Cookie's Castle on its hill, lit from within |
| **Giant Forest** (`over`, wild) | Moss gold `#B8A24A` | Bark `#4A3A2A`, roots, fern `#4E6E34` | Giant roots as bridges, toy-coloured mushrooms near the castle | Shafts through canopy | Mist in hollows | Trunks 4–8 m wide; roots as walls | A music box half-swallowed by a root | The giant hollow tree | Kingdom towers to the east |
| **Cookie's Castle** (`castle`) | Toy red `#C8382E` | Nursery pastels over grey stone; brass `#C9A24A` | Oversized blocks, wallpaper over stone, wind-up keys | Warm interior candles, cold window light | — | Nursery fossilised into a keep | Every toy faces the throne | The music box in the courtyard | — |
| **Harrenvale and the Kingdom** (`kingdom`) | Wheat gold `#D6B45A` | Pale walls, banner blue `#2E4A7A`, split-sun gold | Market stalls, banners, wheat fields, a quarry, gallows | Clear noon, long dusk | Rain fronts, fog mornings | Crenellated walls, square towers, church spire | Voss's wax seals on every door; a struck-out name on the ledger board | The Royal Fortress on the hill | The Mire's drowned bell tower south |
| **Hunting Grounds / Blackwood** (`hunt`) | Pine black-green `#2E3A2C` | Bark black, frost-grey fern | Lodge timbers, hunting stands, antler racks | Cold, dim, low fog | Mist | Vertical pines, the ruined lodge | Collars on posts | The ruined lodge shrine | The Kennels' cave mouth |
| **Royal Kennels** (`kennel`) | Collar red `#9A2A22` | Straw, iron bars, leather | Kennel runs, bowls, chains, the bell gate | Torchlit amber | — | Long vaulted runs | Boe's red collar motif everywhere | Boe's den | — |
| **Dark Mire / Drear** (`mire`) | Cold teal `#3E7A72` | Black water `#0E1A18`, rot green `#5A6A2A`, wax candle | Boardwalks, stilt houses, reeds, bells on posts | Overcast, low contrast, will-o'-wisps | Fog, spore drift | Leaning stilt houses; a sunken chapel | Bells that ring with no rope | The drowned bell tower | The Black Keep across the water |
| **Black Keep** (`keep`) | Rain grey `#5C6068` | Black plate, wet slate, iron | Barracks, armoury racks, crypt niches | Grey rain sky (as shipped), lightning silhouettes | Rain (always) | Brutal square keep, the broken ring at the top | Armour stands with no one in them | The broken ring | Ash below, white sky |
| **Undead Wasteland** (`waste`) | Ash rose `#B89A98` | Ash `#C8C0B8`, bone `#E0D6C2`, cloth rags | Dead villages, rib bridges, banners, graves | Flat white sun, no shadows' warmth | Ash fall | Collapsed roofs, the mesa | Names scratched on everything | Necromancer towers | The Dead Citadel on the mesa |
| **Dead Citadel** (`citadel`) | Corpse green `#6A8A5A` | Green-grey stone, gold leaf `#C8A040` | Vaulted nave, femur throne, roll-hall carvings | Ghost-green fill, gold key on the throne | — | Spired, ribbed | The roll of the March carved floor to ceiling | The Throne of Femurs | The salt road's white glare (epilogue) |

### 1.4 Characters, enemies, bosses, equipment

| Subject | Visual direction | Silhouette rule (must read at 30 px tall on a phone) |
| --- | --- | --- |
| **Player** | Human 7–7.5 heads (bible §3). Practical clothes that show wear; armour reads by slot; the equipped weapon is always visible, on the hand or on the back | Shoulders wider than hips; a clear weapon line; a cloak or hood edge to break the back view |
| Villagers | Same base mesh at 6–8k triangles; aprons, hats, tools; schedule props | One prop per role (a basket, a hammer) |
| Harrenvale people | Cleaner cloth, blue and gold; guards in tabards | Tabard and spear for guards |
| Drear people | Waxed coats, bells on belts | Hunched, lantern held |
| Wolves, hounds | Real animals, readable fur masses; black wolves larger, red eyes (exists) | Head low when stalking, high when alerted |
| Goblins, Redcap | Short, wiry; the Redcap with a red cap and a cleaver | Big head, long arms |
| Bandits, deserters | Ragged leather; deserters in broken plate | Deserters taller with a shield |
| Drowned | Bloated cloth, weeds, chains | Slumped, arms forward |
| Witches | Long coats, bell charms, bone staffs | Tall hats, long sleeves |
| Black guards, keep knights | Black plate, no plumes; keep knights larger | Square shoulders, kite shields |
| Skeletons, undead knights | KayKit-style bone with March tabards in rags | Shield and spear lines |
| Ghosts | Translucent cloth, faces hidden | Fading edges; solid when attacking |
| Necromancers | Robes, censers, bone masks | Staff higher than the head |
| **Cookie** | Plush over brass armature (bible); button eyes; a caller's coat | Round and comic in phase 1; spiky armature in phase 2 |
| **Boe** | A real cocker spaniel (bible: "keep him recognisable"), red collar; ear-wings in phase 3 | Dog silhouette until phase 3 |
| **Finlay** | Stocky, blonde, field-captain black plate (bible), long sword, no shield; helm off in phase 2 | Broad, low stance |
| **Grave King** | Tall crowned skeleton king in rotted gold and green; sceptre and Grave Blade; a cloak of names | Taller than every foe; the crown is the read |
| Weapons | Family by silhouette (blade, head, haft); tier by material (copper, iron, steel, black iron, grave iron) | A mace head is never sword-shaped |
| Armour | Leather (laced, stitched), iron (riveted mail), steel (plate edges), houndhide (fur trims), Black Knight (black plate), grave iron (green-black, bone rivets) | Each set changes the shoulder line |

### 1.5 UI and cinematics

- **UI:** keep leather and brass. Cinzel for titles and Alegreya Sans for text, both self-hosted (P0-05). Item art is painted icons, lit consistently from the top left. Panels have a single texture with no gradients over art.
- **Cinematic language:** short shots (2–4 s), slow dolly, low angle for bosses, letterbox 2.35:1 on wide screens and 2:1 on phones. Never hide a gameplay tell. Every shot is skippable after the first viewing.

## 2. The player character (brief A-02 / A-03)

| Requirement | Specification |
| --- | --- |
| Purpose | Replace the KayKit adventurer as the player and as the base for named NPCs |
| Proportions | 7–7.5 heads; height 1.78 m (male base) / 1.68 m (female base); hands 1.1× real scale (bible "slightly larger hands") |
| Body variants | Two base bodies (the creator's `body` 0–2 maps to them plus a broad build blend shape) |
| Polygons | LOD0 14–16k triangles (body + head + default clothes); LOD1 6k; LOD2 2.5k (beyond 25 m) |
| Head | Separate mesh with three face presets and blend shapes for blink and jaw (N-07); hair as mesh cards (six styles) with a shaved option (exists in code) |
| Textures | One 2048 atlas (High) / 1024 (Medium) / 512 (Low): albedo, normal, ORM (occlusion-roughness-metal). Skin tone and hair colour by shader parameters, not by textures |
| Skeleton | **Use the KayKit joint names and hierarchy** (`root, hips, spine, chest, head, upperarm.l …, handslot.l/.r, upperleg.l …, toes.r`) so every existing KayKit clip retargets with zero renaming. Add `neck`, `clavicle.l/.r`, `jaw`, `cloak.1–3`, `back_slot`, `hip_slot.l/.r`. Drop the IK control bones from the export (runtime IK is code) |
| Equipment | Modular skinned meshes per slot (head, chest, hands, legs, feet, cloak), each weighted to the same skeleton; body parts under armour hidden by a per-slot mask to avoid clipping |
| Attachment points | `handslot.r` main hand, `handslot.l` off hand, `back_slot` two-handed weapon when sheathed, `hip_slot.l` one-handed when sheathed |
| Materials | One lit material (standard + painted chunk) per mesh; dye colours by parameter (the creator's coat colour) |
| Export | glTF 2.0 binary, +Y up, metres, applied transforms, single skin, animations separate (§5) |
| Loaded by | `engine/models.ts` `ModelActor`, `play/gear.ts` `syncGear` (same interface as today) |
| Provenance | Commissioned or built in house with full rights assigned to the owner; source `.blend` delivered |
| Variants required | Two bodies × three faces × six hair styles; armour sets: leather, iron, steel, houndhide, Black Knight, grave iron; cloak |
| Acceptance | At 844×390 Low, the player's shoulders, weapon and cloak read in a back view at the default camera (5.8 m); A/B screenshot against today's model approved by the owner |
| Cost | **Not approved.** Indicative effort 60–120 artist hours for the base and rig, 15–30 hours per armour set; the owner obtains quotes (D5) |

## 3. Environments

### 3.1 Approach

Keep the zone builders and their procedural *placement* (`world/zones/*.ts`, `world/overworld.ts`). Replace procedural *geometry* with kit pieces loaded as instanced glTF. A builder call such as `cottage(x, z, rot)` keeps its signature and places kit pieces instead of boxes, so zones migrate one builder at a time (A-20a…).

### 3.2 Kits

| Kit | Pieces (first pass) | Budget per piece | Texture | Used in |
| --- | --- | --- | --- | --- |
| **Medieval building kit** | Wall 2 m and 4 m (stone, plaster+timber, wattle), corner, door frame and door, window frame and shutter, beam set, roof sections (thatch, slate, tile) at 45° and 60°, ridge, chimney, gable, stair, balcony, porch post, fence, wall cap | 300–1,500 | One 2048 trim sheet (stone, timber, plaster, thatch, slate, tile strips) + tiling 1024 sets | Hearthfen, Harrenvale, Drear, Wasteland villages (dressed) |
| **Castle kit** | Curtain wall, tower (square, round), battlement, gatehouse, arch, buttress, vault rib, column, floor tiles | 500–2,500 | Same trim sheet + castle stone set | Castle, Fortress, Keep, Citadel |
| **Ruins kit** | Broken walls, fallen columns, collapsed roofs, rubble piles | 300–1,200 | Same | Waste, Hunt, Keep |
| **Rocks and cliffs** | 6 rocks, 4 cliff faces, 2 boulders, 3 scree piles | 300–1,000 | Rock set 1024 + triplanar | All outdoor |
| **Trees** | Oak (giant variant), pine, birch, dead tree, willow (Mire), bushes ×3, fern ×2, flowers ×4, reeds | Tree 1.5–2.5k + cards; plants 50–300 | Foliage atlas 2048 | By region |
| **Props** | Barrel, crate, sack, cart, well, market stall, anvil, bench, beehive, laundry line, grave set (5), banner set, bell (3 sizes), lantern, torch, campfire, chains, cages | 100–1,000 | Props atlas | All |
| **Interior dressing** | Tables, beds, shelves, books, candles, rugs, weapon racks, armour stands, crypt niches | 100–800 | Props atlas | Interiors |
| **Region specials** | Nursery blocks and toys (castle); stilt house kit (Drear); femur throne and court niches (Citadel); rib bridge (Waste) | 500–3,000 | Region atlas 1024 | One region each |

### 3.3 Terrain and ground

- **Splat terrain (G-10).** Four layers per zone from a 512 weight texture: grass, dirt, rock and path, with a region swap for the fourth (mud in the Mire, ash in the Waste).
- **Shading.** Triplanar blending on slopes over 35°. Macro tint noise at 40 m scale to kill tiling.
- **Paths.** Painted into the weight map from the existing road splines.
- **Ground cover.** Grass ring (G-11) with density by tier. Flowers are clustered by authored masks, not random.

### 3.4 Landmarks and horizon

Each landmark in §1.3 is a single authored glTF (3–8k triangles) with an impostor (two octahedral views baked to a 512 atlas) for the horizon (G-14). Each zone shows the next zone's landmark impostor at the right bearing.

## 4. Rendering architecture

### 4.1 Implementation order

The order is fixed: each step depends on the previous one being measured.

1. **Benchmark harness (BENCH-01, §8).** Nothing changes visually until the baseline exists.
2. **Culling fix for skinned models (P0-12)** and **draw-call reduction** (G-13: instancing and merging static zone geometry). These buy back budget first.
3. **Image-based lighting (G-01).** Required for PBR to look right.
4. **Material unification (G-02).** One standard material factory with the painted chunk, behind a flag per zone.
5. **Cascaded shadows (G-03)** and the **Medium post** (G-04).
6. **Splat terrain (G-10)** and **grass ring (G-11)**.
7. **LODs and impostors (G-12, G-14)** as kit assets arrive.
8. **Atmosphere (G-05)**, **weather (G-15)**, **interior light plans (G-16)**.
9. **KTX2** (A-10) as soon as the first image textures ship. It is a pipeline step, not a look change.

### 4.2 Features, cost, fallback, test

Costs are **targets** until measured on the reference phones (P0-09).

| Feature | What it does | Low | Medium | High | Ultra | Expected cost (to verify) | Test |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tone mapping | ACES filmic (exists) | ✓ | ✓ | ✓ | ✓ | ~0 | Screenshot compare |
| Colour grade | LUT per region and hour | ✓ (folded into the output pass) | ✓ | ✓ | ✓ | < 0.3 ms on phone | Grade screenshot set |
| IBL / PMREM | Sky to cube, environment lighting | 32 px, per zone | 64 px, per hour | 128 px | 256 px | Regeneration 2–6 ms, amortised over 10 frames | Frame spike log |
| PBR materials | Standard material + painted chunk | ✓ (no normal maps) | Normal maps on heroes | Normal + ORM everywhere | Same | Shader count must not rise; ≤ 12 world programs | `renderer.info.programs` |
| Shadows | Directional | Blob decals under actors | CSM 2 cascades @1024 | CSM 3 @2048 | CSM 4 @4096 | Medium: +1 shadow pass ≈ +40–60% of opaque draw calls | Draw-call delta |
| Ambient occlusion | Contact darkening | Baked vertex AO only | Baked | Baked + GTAO/N8AO half res | Full res | 1.5–3 ms High desktop | Frame log |
| Bloom | Glow on emissives | — | Half-res, 3 mips | Full chain | Same | 0.8–1.5 ms Medium phone | Device |
| Fog / scattering | Height fog + sun in-scatter | Height fog | + in-scatter | + light shafts (screen-space, fog-gated) | Same | Shafts 1 ms High | Screenshot at 09:00 forest |
| Water | Existing shader + depth tint | No glitter, opaque edge | Normal | + depth fade | + planar reflection in two hero spots | Reflection doubles scene cost in view; hero spots only | Device |
| Vegetation wind | Vertex shader sway | ✓ (cheap) | ✓ | ✓ | ✓ | Negligible | Visual |
| Grass ring | Instanced blades | Off | 25 m | 45 m | 60 m | Medium ≤ 40k blades | Count |
| Weather | Rain, wetness, ash | Rain particles near camera only; wetness uniform | Same + puddle decals | + splashes | Same | ≤ 1 ms | Device |
| Anti-aliasing | MSAA from renderer (exists) | Off (pixel ratio 1) | MSAA 4× | MSAA 4× | SMAA + MSAA | — | Edge screenshot |
| Pixel ratio cap | — | 1.0 | 1.5 | 2.0 | Device | — | — |
| Draw distance | — | 100 m + impostors | 150 m | 200 m | 260 m | — | Benchmark |

**Not adopted:**

- real-time global illumination;
- screen-space reflections;
- volumetric fog with ray marching;
- WebGPU as the only path;
- a new engine.

None of these are justified on phones at this scale.

### 4.3 Budgets (unchanged from V3, now set against measurements)

| Budget | Low (phone) | Medium (phone) | High (desktop) | Measured today, Hearthfen square | Gap at Low |
| --- | --- | --- | --- | --- | --- |
| Draw calls | ≤ 120 | ≤ 180 | ≤ 400 | 254 (Low) | −53% needed |
| Triangles | ≤ 250k | ≤ 450k | ≤ 1.5M | 779k (Low) | −68% needed |
| Frame time | p95 ≤ 33.3 ms | p95 ≤ 33.3 ms | p95 ≤ 16.7 ms | Not measured | — |

The budgets are **not** weakened to fit the new graphics. The reductions come from:

1. Re-enabling culling on skinned actors.
2. Merging and instancing static village geometry.
3. Grass density by tier.
4. LODs on trees and buildings.

Devin must log `__veyr.heavy(20)` for each benchmark scene first and attribute the gap before choosing which to do (BENCH-02).

## 5. Animation system

### 5.1 Strategy

- **One humanoid skeleton** (the KayKit names, §2), used by:
  - the player;
  - NPCs;
  - every humanoid foe, including skeletons, which already share it;
  - Finlay;
  - the Grave King.
- **One quadruped convention** for wolves, hounds, boars and Boe, based on the Quaternius wolf rig.
- Bosses with unique bodies (Cookie) keep their own rig and the procedural `Poser`.

### 5.2 Clip naming

`<Family>_<Action>_<Variant>`, for example:

- `Sword_Light_1`, `Sword_Heavy`, `Sword_Charged`, `Sword_Run_Attack`;
- `Loco_Run_F`, `Loco_Strafe_L`, `Loco_Turn_180`;
- `React_Hit_Back`, `React_Stagger`, `React_Knockdown`, `React_GetUp`;
- `Death_Fwd`;
- `Roll_F`;
- `Block_Idle`, `Parry`;
- `Emote_Point`.

KayKit names stay valid through an alias table (`1H_Melee_Attack_Chop` → `Sword_Light_1`) so nothing breaks during migration.

### 5.3 Markers (one format, shared by code and art)

Sidecar `clips.json` beside each model (glTF has no standard event track, and Blender's exporter does not export pose markers):

```json
{ "Sword_Light_1": { "len": 0.60, "windup_end": 0.18, "active": [0.18, 0.30], "cancel_from": 0.45,
                     "trail": [0.15, 0.32], "step": [0.0, 0.2, 0.35], "sfx": { "swing": 0.16 } } }
```

`tools/assets/export_markers.py` writes it from Blender pose markers. For KayKit clips the file is authored once by hand. One accessor (`engine/anim/markers.ts`) serves gameplay (the hit window), effects (the trail), audio (swing) and footsteps (`step`). **Gameplay reads damage windows only from here**, so animation and hits cannot disagree (K-01).

### 5.4 Blending architecture

`engine/anim/` contains:

| Module | Role |
| --- | --- |
| `Locomotion` | 1D blend by speed (idle, walk 2.2, run 5.2, sprint 7.0 m/s); start, stop and 180° turn clips; 2D strafe blend under lock |
| `ActionSlot` | One full-body action at a time with cross-fade-in 0.08 s and out 0.15 s; its normalised time drives the markers |
| `UpperLayer` | Additive upper-body clips: drink, cast, block-while-moving |
| `FootIK` | Two-bone IK per leg from `groundAt`, ±25 cm, blended out during actions |
| `LookAt` | Head and chest toward the lock target or dialogue partner, clamped 60° |

### 5.5 Migration from today's code

1. Wrap `ModelActor.pose()` behind the new `ActionSlot` API. Behaviour is identical, verified by harness frame captures (N-00).
2. Move the player to `Locomotion` + `ActionSlot` with KayKit clips (N-01).
3. Move humanoid foes (N-03).
4. Quadrupeds (N-06).
5. The procedural `Poser` stays for Cookie, the rocking horse and fallback.

### 5.6 Required clip list (minimum viable set, per humanoid)

| Category | Clips | Today (KayKit) |
| --- | --- | --- |
| Locomotion | Idle, Walk, Run, Sprint, Start, Stop, Turn180, Strafe L/R/B | Idle, Walking_A, Running_A (rest missing) |
| Defence | Block_Idle, Block_Hit, Parry, Guard_Break | Blocking (others missing) |
| Evasion | Roll F/B/L/R | Dodge_Forward only |
| Reactions | Hit F/B/L/R, Stagger, Knockdown, GetUp | Hit_A only |
| Death | Death F/B | Death_A |
| Per family (×6) | Light 1–3 (2 for slow families, 4 for daggers), Heavy, Charged, Run_Attack, Finisher | Four 1H attacks + one 2H chop shared |
| Other | Drink, Cast, Interact, Talk gestures ×3 | Spellcast, Interact |

**Source order:**

1. KayKit CC0 clips that fit.
2. Mixamo, baked into our glTF only (licence: no raw redistribution).
3. Hand-keyed in Blender for the family signature attacks.
4. Commissioned (owner decision).

**Never** uncleaned generative motion as final.

## 6. Effects and presentation

| Effect | High | Low fallback | Gameplay-critical? |
| --- | --- | --- | --- |
| Weapon trail | Ribbon from marker `trail` window, tinted by family | Shorter ribbon, no texture | No |
| Impact by surface | Particles + decal + sound (flesh, bone, wood, metal, cloth, toy, water) | Sound + 4 particles | No |
| Hit-stop and shake | By family (campaign design §6.5) | Same (hit-stop is feel, bible) | No |
| Dust (roll, land, footsteps) | Puffs + prints in mud and snow | Puffs only | No |
| Water splash | Ring + droplets | Ring | No |
| Fire / embers | Flicker light + particles | Emissive flicker, no light | No |
| Ember spell | Trail, impact light, scorch | Trail only | No |
| Boss tells | Body pose + ground decal + sound | **Identical on Low** (bible §26: the tell must survive) | **Yes** |
| Unparryable tell | Red flash on the weapon + distinct sound | Same | **Yes** |
| Rain and wet | Particles near camera, wet sheen | Particles, no sheen | No |
| Boss intro shot | Shot system (C-01) | Same, cheaper post | No |
| Victory / reward | Card, light shaft, music sting | Card, sting | No |
| Region reveal | Name card + 3 s shot of the landmark | Name card | No |

Readability rule: no gameplay-critical information depends on post-processing, particles or colour alone. Every tell has a pose, a shape and a sound.

## 7. Asset briefs (prioritised)

Priority is visible gain per cost. **No commission is approved** (D5).

| # | Asset | Use | Tris (LOD0/1/2) | Texture | Rig / anim | Variants | Licence | Loaded by | Task |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Player base + rig | Player, NPC base | 15k / 6k / 2.5k | 2048 atlas | KayKit-compatible skeleton; clip set §5.6 | §2 | Owned, source delivered | `models.ts`, `gear.ts` | A-01, A-02 |
| 2 | Medieval building kit + trim sheet | Every settlement | 300–1,500 per piece | 2048 trim + 1024 sets | — | Stone, plaster, wattle; three roofs | Owned or CC0 base re-painted | Zone builders | A-20 |
| 3 | Terrain layer sets | All outdoor | — | 1024 per layer (albedo, normal, ORM) | — | Grass, dirt, rock, path, mud, ash | CC0 (ambientCG / Poly Haven) graded | `engine/terrain.ts` | G-10 |
| 4 | Trees and plants | Forest, Hunt, Mire | 1.5–2.5k + cards | 2048 foliage atlas | Wind vertex colour | Five species | Owned or CC0 | `engine/kit.ts` | A-22 |
| 5 | Rocks and cliffs | All outdoor | 300–1,000 | 1024 + triplanar | — | 15 pieces | Owned or CC0 | Zone builders | A-21 |
| 6 | Armour sets on the new base | Player | 2–5k per piece | 1024 per set | Skinned to the base | Six sets | Owned | `gear.ts` | A-03 |
| 7 | Weapons per family and tier | Player, foes | 800–2,500 | Shared 1024 weapon atlas | Grip point aligned to `handslot` | Six families × five metals | Owned | `play/weapons.ts` | EC-02 |
| 8 | Grave King + arena kit | Final boss | 18–22k; arena pieces 500–3,000 | 2048 | Humanoid skeleton, unique clip set | Phases: crowned, cracked crown | Commission or in house | `bosses/graveking.ts`, `zones/citadel.ts` | BS-01, A-08 |
| 9 | Finlay | Boss | 16–20k | 2048 | Humanoid; helm-off state | Helm on/off | Same | `bosses/finlay.ts` | A-07 |
| 10 | Boe | Boss | 12–15k | 2048 | Quadruped + wing bones | Collar glow, ear-wings | Same | `bosses/boe.ts` | A-06 |
| 11 | Cookie | Boss | 12–15k | 2048 | Own rig (Poser kept) | Coat closed/open | Same | `boss.ts` | A-05 |
| 12 | Foe family hero meshes | Most fought foes | 3–8k | 1024 | Humanoid or quadruped | Goblin, bandit/deserter, drowned, witch, black guard, ghost, necromancer | Same | `play/mobs.ts` | A-04 |
| 13 | Props, interiors, region specials | Dressing | 100–3,000 | Atlases | — | §3.2 | Owned or CC0 | Zone builders | A-23 |
| 14 | Landmark impostors | Horizon | 3–8k + 512 impostor | — | — | One per region | Owned | `zones/*` | G-14 |
| 15 | Hunt elites, courtiers, toy soldiers, nursery props | Gameplay additions | Reuse + attachments | Existing | Existing | Campaign design | — | mobs, bosses | EX-02, BS-01, RG-01 |

**Export standard for all assets.**

- glTF 2.0 binary.
- Meshopt + quantisation.
- KTX2: ETC1S for colour, UASTC for normals.
- Names per art bible §28.
- One row in `Docs/art/ASSET_REGISTER.csv`, giving source, licence, author, date, tool, and AI assistance (yes/no and how it was cleaned).

## 8. Benchmark and screenshot procedure (BENCH)

**Scenes.** The six fixed views used today:

| Scene | Zone | Local x, z | Facing (yaw) | Hour |
| --- | --- | --- | --- | --- |
| `hearthfen_square` | `over` | 1.5, −16 | 3.3 | 10 |
| `forest_edge` | `over` | −4, 72 | 0.1 | 13 |
| `harrenvale` | `kingdom` | 0, 0 | 0.5 | 15 |
| `mire` | `mire` | 0, 0 | 0.4 | 14 |
| `keep` | `keep` | 0, 40 | 0 | 12 |
| `waste` | `waste` | 0, 0 | 0.3 | 13 |

Four more are added for V4 targets:

- the castle nursery arena;
- the Kennels;
- the Citadel throne;
- the cold-open Kingsroad.

**Settings.** Each scene at Low, Medium and High. Viewports:

- 390×844 portrait;
- 844×390 landscape;
- 1280×720;
- 1920×1080.

Device pixel ratio 1 headless.

**Procedure** (`web/scripts/bench.mjs`, BENCH-01):

1. Fresh single-player character with `god` on.
2. For each scene: `setHour`, `loadZone`, `teleport`, `face`, then wait for 10 frames.
3. Record `__veyr.perf()` (calls, triangles, geometries, textures, programs) and `__veyr.heavy(20)`.
4. Take a screenshot with the HUD hidden.
5. Save JSON plus PNGs under `Docs/perf/bench/<date>-<commit>/`.

**What counts.**

- **Headless** results are valid for counts and screenshots only.
- **Device** runs use the same scenes through a `?bench=1` URL on the reference phones, with a 60 s `perfLog` per scene for frame-time percentiles.

**Rule.** Every graphics PR attaches the before/after JSON and screenshots for the scenes it touches, at Low and High, at 844×390 and 1280×720.

## 9. Pipeline steps (unchanged in substance)

1. Source in Blender under `art/source/…` (LFS or external store; never in `web/public`).
2. Export glTF.
3. `tools/assets/import.mjs` (A-11) runs gltf-transform: dedupe, prune, weld, simplify for LODs, meshopt, KTX2, resample.
4. Checks against budget, bone names and licence row. The script fails if any check fails.
5. Output to `web/public/models/<category>/`.
6. Register the asset.

## 10. Audio direction (summary; tasks AU-* in the backlog)

Audio carries gameplay information:

- every attack tell has a sound;
- every surface has footsteps;
- every material has an impact.

Keep the synthesised system for UI and ambience beds, and add recorded foley for:

- footsteps on grass, dirt, stone, wood, water and ash;
- weapon impacts on flesh, bone, wood, metal, shield and toy;
- armour movement in leather, mail and plate.

Also:

- **Bosses:** each gets a motif (exists) and a tell sound per attack.
- **Regions:** each gets an ambience bed with three layers (base, wildlife, weather).
- **Music:** stems already cross-fade; add a victory sting and a reward sting.
- **Format:** Opus ≤ 96 kbps, streamed.
- **Sources:** CC0/CC-BY only, registered.
