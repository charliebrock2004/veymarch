# Local modifications (Veyrmarch)

Upstream: https://github.com/majidmanzarpour/threejs-procedural-animals @ c95ae49 (MIT, see LICENSE). Copied from
`vendor-assets/procedural-animals/` on branch `assets/free-packs`. Changes, all marked `LOCAL MODIFICATION` in the source:

1. `src/registry.js`: only the species the game uses (wolf, dog, deer, horse) keep their loader line.
2. `src/core/build/pipeline.js` and `src/index.d.ts`: a `mob` quality tier (sculpt resolution 4.5) between `low` and
   `crowd`, to keep each creature under the 12,000-triangle budget. Measured: wolf 11,778, dog 11,300, horse 11,704,
   deer 8,356 triangles.
