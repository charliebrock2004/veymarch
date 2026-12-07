import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loadModel } from "../engine/models";

/**
 * Item art: containers, furniture, light and bench props, drawn from small CC0 models.
 * Each file is one untextured mesh with its colours in the vertices, so it joins the same
 * batches and instanced pieces as the procedural shapes it replaces. Geometry is loaded once
 * at start; a model that fails to load leaves its caller on the procedural shape.
 */
const FILES = {
  chest: "shared_container_chest_a",
  barrel: "shared_container_barrel_a",
  crate: "shared_container_crate_a",
  trunk: "shared_container_trunk_a",
  sack: "shared_container_sack_a",
  weaponChest: "shared_container_weaponchest_a",
  swordRack: "shared_prop_swordrack_a",
  bucket: "shared_misc_bucket_a",
  table: "shared_furniture_table_a",
  chair: "shared_furniture_chair_a",
  bed: "shared_furniture_bed_a",
  bench: "shared_furniture_bench_a",
  workbench: "shared_furniture_workbench_a",
  homeBench: "shared_furniture_workbench_b",
  alchemy: "shared_craft_alchemy_a",
  torch: "shared_light_torch_a",
  lanternPost: "shared_light_lantern_a",
} as const;

export type ItemKey = keyof typeof FILES;

const loaded = new Map<ItemKey, THREE.BufferGeometry>();

async function geometry(key: ItemKey) {
  const template = await loadModel(`/models/${FILES[key]}.glb`);
  template.scene.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  template.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const g = mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(name)) g.deleteAttribute(name);
    parts.push(g.index ? g.toNonIndexed() : g);
  });
  const merged = parts.length ? mergeGeometries(parts, false) : null;
  if (!merged) throw new Error(`Item model has no mergeable geometry: ${key}`);
  return merged;
}

/** Loads every item model. Never rejects: a model that cannot load is simply absent. */
export async function loadItemGeometry() {
  await Promise.all((Object.keys(FILES) as ItemKey[]).map(async (key) => {
    try {
      loaded.set(key, await geometry(key));
    } catch (e) {
      console.warn("Item model unavailable, using the procedural shape:", key, e);
    }
  }));
}

/** A fresh copy (callers transform it), scaled about its base; null when the model is not loaded. */
export function itemGeometry(key: ItemKey, scale: number | [number, number, number] = 1): THREE.BufferGeometry | null {
  const g = loaded.get(key);
  if (!g) return null;
  const copy = g.clone();
  if (typeof scale === "number") {
    if (scale !== 1) copy.scale(scale, scale, scale);
  } else copy.scale(scale[0], scale[1], scale[2]);
  return copy;
}
