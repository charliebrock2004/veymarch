import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loadModel } from "../engine/models";

export type NatureGeometry = { tree: THREE.BufferGeometry; rock: THREE.BufferGeometry; grass: THREE.BufferGeometry };

async function geometry(url: string) {
  const template = await loadModel(url);
  template.scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  template.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    parts.push(g);
  });
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error(`Nature model has no mergeable geometry: ${url}`);
  return merged;
}

export async function loadNatureGeometry(): Promise<NatureGeometry> {
  const [tree, rock, grass] = await Promise.all([
    geometry("/models/over_nature_tree_a_lod0.glb"),
    geometry("/models/over_nature_rock_a.glb"),
    geometry("/models/over_nature_grass_a.glb"),
  ]);
  return { tree, rock, grass };
}
