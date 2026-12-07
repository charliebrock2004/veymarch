# Kiln + loom village props

These definitions use only the MIT-licensed `uilianks/kiln` and `uilianks/loom` repositories.
They are build-time tools; their source remains outside the web bundle.

```sh
export KILN_ROOT=/path/to/uilianks-kiln
export LOOM_ROOT=/path/to/uilianks-loom
npm --prefix web run build:reuse-assets
```

The loom build creates all eight maps for pale stone, dark timber, thatch and cobble. The build script
copies those outputs into `web/src/game/assets/loom/`; `applyLoomMaterials` applies the shared albedo,
normal, roughness, metallic and AO maps to the existing Batch 1 material-factory results. Kiln keeps
the GLBs loader-native and the packed display shares its geometry/material resources at runtime.
