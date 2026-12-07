# Third-party notices

This file records the external sources used by Graphics Batch 1, following the
reuse-plan format. The repository's existing dependency and asset inventory is
kept in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Graphics Batch 1

| Asset/source | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| three.js `Sky` addon | https://github.com/mrdoob/three.js/blob/r186/examples/jsm/objects/Sky.js | MIT | Included in existing `three` dependency |
| `web/src/game/assets/toposcope_sunset_1k.hdr` | https://polyhaven.com/a/toposcope_sunset | CC0 1.0 | Yes |

The Poly Haven HDRI was downloaded from its 1K HDR endpoint on 2026-12-07;
SHA-256: `9cd21b7c45380368a87fe6a0251461faae5dd94a81b9d570762a74972d553f12`.

## Graphics Batch 5

The existing animal GLBs are converted Quaternius Ultimate Animated Animal
Pack files. The official pack page was checked on 2026-12-07 and lists this
exact pack as CC0; Quaternius' FAQ notes that licensing is per-pack, so this
is not generalized to other Quaternius releases.

| Asset/source | Source | Licence | Web delivery |
| --- | --- | --- | --- |
| `web/public/models/animal_{deer,horse,husky,stag,wolf}.glb` | https://quaternius.com/packs/ultimateanimatedanimals.html | CC0 1.0 | Yes |
| `web/public/models/adv_*.glb` | https://kaylousberg.itch.io/kaykit-adventurers | CC0 1.0 | Yes |
| `web/public/models/skeleton_*.glb` | https://kaylousberg.itch.io/kaykit-skeletons | CC0 1.0 | Yes |
| `web/public/models/weapon_*.glb` | Authored in this repository by Veyrmarch | Project-owned | Yes |

The weapon kit was authored from primitive meshes in Blender 5.3.0 by
`web/scripts/build-weapon-glbs.py`; it contains no third-party geometry or
textures. KayKit's Adventurers and Skeletons pages were re-checked on
2026-12-07 and identify the free packs as CC0.
