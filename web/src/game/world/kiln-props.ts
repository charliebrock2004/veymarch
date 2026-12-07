import * as THREE from "three";
import { loadModel } from "../engine/models";

/** One packed GLB keeps the loom textures shared when several village props are displayed. */
export const KILN_VILLAGE_KIT = "/models/over_kiln_kit_a.glb";
export const KILN_PROP_URLS = {
  crate: "/models/over_kiln_crate_a.glb",
  barrel: "/models/over_kiln_barrel_a.glb",
  sack: "/models/over_kiln_sack_a.glb",
  fenceSegment: "/models/over_kiln_fence_a.glb",
  marketPost: "/models/over_kiln_marketpost_a.glb",
  marketRoof: "/models/over_kiln_marketroof_a.glb",
  stallCounter: "/models/over_kiln_stallcounter_a.glb",
  torch: "/models/over_kiln_torch_a.glb",
  brazier: "/models/over_kiln_brazier_a.glb",
  hayBale: "/models/over_kiln_haybale_a.glb",
  stoneTrough: "/models/over_kiln_trough_a.glb",
} as const;

/** Load the packed asset through the normal GLTFLoader cache and place a small market display. */
export async function addKilnVillageDisplay(root: THREE.Object3D, groundAt: (x: number, z: number) => number) {
  const { scene } = await loadModel(KILN_VILLAGE_KIT);
  const display = new THREE.Group();
  display.name = "kiln-village-display";
  const placements: [string, number, number, number][] = [
    ["market_post", 5.6, -4.7, 0], ["market_post", 7.7, -4.7, 0], ["market_roof", 6.65, -4.7, 1],
    ["stall_counter", 6.65, -4.02, 1], ["barrel", 7.9, -3.8, 1], ["crate", 5.55, -3.8, 0.8],
    ["sack", 5.1, -4.05, 1], ["torch", 7.9, -4.7, 1], ["brazier", 8.45, -4.0, 1],
  ];
  for (const [name, x, z, scale] of placements) {
    const source = scene.getObjectByName(name);
    if (!source) continue;
    const prop = source.clone(true);
    prop.position.set(x, groundAt(x, z), z);
    prop.scale.setScalar(scale);
    prop.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; } });
    display.add(prop);
  }
  root.add(display);
  return display;
}
