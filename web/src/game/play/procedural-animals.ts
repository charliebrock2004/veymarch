import * as THREE from "three";
import { buildQuad, poseQuad, Poser, type QuadAction, type Rig } from "../engine/rig.ts";

/**
 * Small host boundary for threejs-procedural-animals.
 *
 * The GitHub package is not vendored in this checkout because the sandbox cannot
 * resolve github.com. Keeping the boundary here means the verified package can
 * replace this adapter without touching gameplay, saves, or spawn rules.
 */
export type AnimalSpecies = "dog" | "wolf" | "deer" | "horse";
export type AnimalQuality = "medium" | "low";

export type Animal = {
  object: THREE.Object3D;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  gears: { walk: number; trot: number };
  follow(target: THREE.Vector3, velocity?: THREE.Vector3): void;
  stop(): void;
  update(dt: number): void;
  play(action: string): Promise<"done">;
  dispose(): void;
};

const DOG_ACTIONS = new Set(["greet", "playbow", "sniff", "dig"]);

function rigFor(species: AnimalSpecies, seed: number, quality: AnimalQuality): Rig {
  const v = 0.92 + ((Math.abs(seed * 1103515245) % 17) / 100);
  const scale = quality === "low" ? 0.96 : 1;
  if (species === "deer") return buildQuad({ kind: "deer", fur: 0x8a6a48, belly: 0xd8c8b0, antlers: seed % 2 === 0, size: scale });
  if (species === "wolf") return buildQuad({ kind: "wolf", fur: 0x55504a, belly: 0x9a9080, size: 1.18 * scale * v });
  return buildQuad({ kind: "dog", fur: species === "horse" ? 0x8a5a36 : 0x4c382b, belly: 0x9a7556, size: (species === "horse" ? 1.55 : 1) * scale * v, collar: species === "dog" ? 0x9a2e2e : undefined });
}

/** Local stand-in implementing the same host-facing contract as createAnimal/follow. */
export function createAnimal(species: AnimalSpecies, options: { seed: number; quality?: AnimalQuality; position?: THREE.Vector3 }): Animal {
  const rig = rigFor(species, options.seed, options.quality ?? "medium");
  const poser = new Poser(rig);
  const position = (options.position ?? new THREE.Vector3()).clone();
  const velocity = new THREE.Vector3();
  const target = new THREE.Vector3();
  let action: QuadAction = "none";
  let actionT = 0;
  let phase = options.seed * 0.71;
  let disposed = false;
  const object = rig.group;
  object.position.copy(position);
  object.name = `procedural_animal_${species}_${options.seed}`;
  return {
    object,
    position,
    velocity,
    gears: { walk: 1.5, trot: 3.2 },
    follow(next, nextVelocity = new THREE.Vector3()) {
      target.copy(next);
      velocity.copy(nextVelocity);
    },
    stop() { velocity.set(0, 0, 0); },
    update(dt) {
      if (disposed) return;
      const dx = target.x - position.x;
      const dz = target.z - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 2.2) {
        const speed = Math.min(3.2, distance * 1.5);
        velocity.set(dx / Math.max(distance, 0.001) * speed, 0, dz / Math.max(distance, 0.001) * speed);
        position.addScaledVector(velocity, dt);
        object.rotation.y = Math.atan2(velocity.x, velocity.z);
      } else velocity.multiplyScalar(Math.max(0, 1 - dt * 8));
      phase += dt * (2 + Math.min(velocity.length(), 3));
      actionT = Math.max(0, actionT - dt);
      poser && poseQuad(poser, { t: phase, move: velocity.length(), phase, action, at: actionT }, dt);
      object.position.copy(position);
    },
    async play(name) {
      if (species === "dog" && !DOG_ACTIONS.has(name)) return "done";
      action = name === "playbow" || name === "dig" ? "crouch" : "none";
      actionT = 0.8;
      return "done";
    },
    dispose() { disposed = true; object.parent?.remove(object); },
  };
}

export const PROCEDURAL_ANIMALS_SOURCE = "https://github.com/majidmanzarpour/threejs-procedural-animals";
export const PROCEDURAL_ANIMALS_PIN = "c95ae49";
