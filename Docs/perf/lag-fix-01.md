# Lag fix 01 (WORK IN PROGRESS: code changes are NOT yet measured)

Evidence label: HEADLESS (SwiftShader). Counts only, never frame time. Commit base: 8c6a8cb (main).

## Baseline (Low, Hearthfen square, cold, 1280x720, bench.mjs view 1)
- main 164 calls / 638,790 tris, plus "other" 15 calls (fire overlay running on Low), total 179 calls. Budget: <=120 calls / <=250k tris.
- Programs 60 (28 budget; Nov-29 baseline was 33). Textures 49, geometries 88.
- By category (calls/tris): actor 115/64k, foliage 17/431k, prop 15/73k, building 8/12k, terrain 1/49k, untagged(fire) 15/11.

## Findings, ranked
1. **Grass draws on Low despite "grass ring 0".** `Scatter.cull(dist=0)` still showed chunks with centre < 0 + 0.75*chunk (36 m). ~2,970 instances = ~355k of the 639k tris (the 11 instanced "overworld>" draws).
2. **Actors: 115 of 179 calls.** Skinned meshes are `frustumCulled=false`, so every NPC/mob/peer within range is drawn, one call per body part, even behind the camera (the bench view faces the gate; only the player is on screen).
3. **Fire overlay on Low.** Fires were enabled by "nearest 5" with no distance limit, so any zone with fires kept the HDR scene-target path on, even for fires hundreds of metres away. Adds 15 "other" calls and a full-res HDR pass (costly on phones).
4. **Ground clutter / ferns / wheat** drawn out to ~120-140 m on Low (clutter 52k tris, 7 calls).
5. **Per-frame allocation:** `updateFireFx` filtered, mapped, sorted and built a Set every frame.
6. **Shader programs 33 -> 60 on Low is in main.** Cold Low view 1 by merge: 9db72cf = 30, e3d41b1 = 33. (e06817e, 3d0175d, 2e40603 runs were still going when stopped; their logs were in the scratchpad.) Many programs are `onBeforeCompile` variants (windy/paint/Standard instead of Lambert from the PBR and village-kit batches) plus ShaderMaterials from the fire layer. Not yet reduced.
7. Not touched (off-limits): `net/solo.ts` snapshot saves dump the whole PGlite DB on the main thread; a possible hitch source worth a separate look.

## Code changes in this commit (unmeasured)
- `engine/kit.ts`: distance 0 now hides all chunks; `Cullable.detail` flag (Scatter, prop ChunkBatch).
- `Game.ts cull()`: Low grass off, Medium grass 25 m (was 40; spec in README §2), High unchanged at 60. Detail scatter capped at 50 m Low / 100 m Medium. High unchanged.
- `Game.ts draw()`: actors (NPC, mob, peers) outside the padded view frustum are hidden for the render only, then restored. Pad 1.5 m Low, 8 m Medium/High (shadow casters).
- `Game.ts updateFireFx`: fires only count within 45/70/100 m (Low/Medium/High); no per-frame allocation.
- Low visual change: nearby grass tufts are gone on Low (per the spec's "grass ring 0"); needs owner sign-off. High is not changed by any of this except the actor frustum cull.

## Still to do
- After numbers for Low/Medium/High at Hearthfen square plus one other busy area; bench validate; `npm test`; build (tsc and vite build were clean at last run); before/after screenshots.
- Programs: reduce duplicates; actor part merging (needs model files, owned by the artwork sessions).
- Before shot: scratchpad `before/shots/hearthfen_square_low_1280x720.png` (not committed).
