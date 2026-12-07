import * as THREE from "three";
import type { Mats } from "./materials";

const files = import.meta.glob("../assets/loom/*_*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const loader = new THREE.TextureLoader();
const url = (name: string, map: string) => files[`../assets/loom/${name}_${map}.png`];

/** Applies loom's generated maps to the already-created shared Batch 1 materials. */
export function applyLoomMaterials(mats: Mats) {
  const jobs: [keyof Mats, string][] = [["stone", "pale_stone"], ["planksDark", "dark_timber"], ["thatch", "thatch"], ["flagstone", "cobble"]];
  for (const [key, name] of jobs) {
    const material = mats[key] as THREE.MeshStandardMaterial;
    const load = (map: string, color = false) => {
      const source = url(name, map); if (!source) return;
      const texture = loader.load(source); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; if (color) texture.colorSpace = THREE.SRGBColorSpace;
      material[map === "albedo" ? "map" : map === "normal" ? "normalMap" : map === "roughness" ? "roughnessMap" : map === "metallic" ? "metalnessMap" : "aoMap"] = texture as never;
      material.needsUpdate = true;
    };
    load("albedo", true); load("normal"); load("roughness"); load("metallic"); load("ao");
  }
}
