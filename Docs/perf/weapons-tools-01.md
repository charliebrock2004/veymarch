# Weapons and tools artwork 01: Low-tier counters

Held weapons, shields and tools now load CC0 GLBs (`web/public/models/shared_held_*.glb`) in place of the
code-built models. Measured with `web/scripts/weapons-shots.mjs` at `quality=low`, 960×440, one frame per item,
camera 3 m behind the player at 11:00. Software WebGL (SwiftShader) on the build machine, not a phone GPU.
Counters are `renderer.info.render` for that frame.

| Item | Before calls | After calls | Before tris | After tris | Δ tris |
|---|---|---|---|---|---|
| Iron Sword | 270 | 275 | 353,819 | 360,576 | +6,757 |
| Iron Axe | 218 | 227 | 269,198 | 276,075 | +6,877 |
| Iron Pick | 218 | 227 | 269,122 | 276,075 | +6,953 |
| Kite Shield (Steel) | 219 | 229 | 269,246 | 277,475 | +8,229 |

Geometries +12 to +13 and textures +2 in each case (the GLB's own buffers, no texture images shipped).
Programs +2. The frame's total triangles are dominated by the scene, so the held-item change is about 2% of the frame.

Held model budgets (asset gate): every `shared_held_*` file is at most 1,400 triangles, under the `hero_prop` cap of 3,000.

Comparison image (before left column, after right column, same view): `Docs/perf/weapons-tools-01/low-before-after.webp`.

## Not done

- No bow. The vendor pack has no bows; the bow is to be built in code and swapped for a GLB later.
- No fishing rods. The brief asked for them only where cheap; none were attempted.
- No phone or real-GPU measurement. The numbers above are software-rendered and are a relative check only.
- The held weapons read small at this camera distance; a closer hand-held framing is still to be checked.
