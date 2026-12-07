import * as THREE from "three";
import type { Animal, ActionName } from "../vendor/procedural-animals/src/index.js";
import type { DisposeLater } from "./dispose";

/**
 * A generated animal (the vendored procedural-animals library, MIT; see vendor/procedural-animals/MODIFICATIONS.md)
 * behind the small surface the mob and steed code use on a ModelActor. The library's own locomotion is not used for
 * position: the animal is pinned at the origin of `root`, and its gait runs in place for the velocity the owner gives
 * it with `drive`. The owner moves `root` and turns it, as it does for any model. Actions (attack, hit, death, eat)
 * play once when the pose name changes to them.
 */

const ZERO = new THREE.Vector3();
const _v = new THREE.Vector3();
const ACTION: Record<string, ActionName> = { Attack: "attack", Attack_Headbutt: "attack", Death: "death", Idle_HitReact_Left: "hit", Eating: "eat" };
const LOCOMOTION = new Set(["Idle", "Walk", "Gallop"]);

type Lib = typeof import("../vendor/procedural-animals/src/index.js");
let lib: Promise<Lib> | null = null;

/** Builds one animal. The library is loaded on first use, so it costs nothing in the main bundle. */
export function createBeast(species: string, o: { seed: number; variant?: string }): Promise<BeastActor> {
  lib ??= import("../vendor/procedural-animals/src/index.js");
  return lib
    .then((m) => m.createAnimal(species, { seed: o.seed, variant: o.variant, quality: "mob", worker: true }))
    .then((animal) => new BeastActor(animal));
}

export class BeastActor {
  readonly root = new THREE.Group();
  private current = "";
  private disposed = false;
  private lit: THREE.MeshStandardMaterial[] = [];

  constructor(readonly animal: Animal) {
    this.root.name = "beast";
    this.root.add(animal.object);
    // the library draws its body without frustum culling, so every animal in a zone is always drawn. The body is
    // culled like any mesh instead, with a bounding sphere of its rest pose plus a margin for the limbs' motion.
    const body = animal.object.getObjectByName("base") as THREE.Mesh | undefined;
    if (body) {
      body.frustumCulled = true;
      body.geometry.computeBoundingBox();
      const box = body.geometry.boundingBox!;
      const sphere = new THREE.Sphere();
      box.getCenter(sphere.center);
      sphere.radius = box.getSize(_v).length() / 2 + 1;
      body.geometry.boundingSphere = sphere;
    }
    animal.follow(ZERO, ZERO);
    animal.update(0);
    animal.object.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        if ((mat as THREE.MeshStandardMaterial).emissive) this.lit.push(mat as THREE.MeshStandardMaterial);
      }
    });
  }

  has(name: string) {
    return name in ACTION || LOCOMOTION.has(name);
  }

  /** Actions play at their own pace, so a clip is never scrubbed: its length is not used. */
  duration(_name: string) {
    return 1;
  }

  /** Scale so the top of the animal stands `h` metres above its feet. */
  fit(h: number) {
    this.root.scale.setScalar(1);
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.animal.object);
    const y = box.max.y - Math.min(0, box.min.y);
    if (y > 0 && Number.isFinite(y)) this.root.scale.setScalar(h / y);
    return this;
  }

  /** Ground speed in m/s. The gait follows it; position stays with the owner. */
  drive(speed: number) {
    if (this.disposed) return;
    this.animal.follow(ZERO, _v.set(0, 0, Math.max(0, speed)));
  }

  /** Advances the animal by `dt`. An action name plays its action once; locomotion names are read from `drive`. */
  pose(name: string, dt: number, _at?: number, _rate?: number, _fade?: number) {
    if (this.disposed) return;
    if (name !== this.current) {
      this.current = name;
      const act = ACTION[name];
      if (act) void this.animal.play(act);
    }
    this.animal.update(dt);
  }

  flash(on: boolean) {
    for (const m of this.lit) {
      m.emissive.setHex(on ? 0xff8866 : 0x000000);
      m.emissiveIntensity = on ? 0.9 : 0;
    }
  }

  /** A named attachment point (`seat` on a horse, `mouth`, `head`, `back`), or any named object. */
  node(name: string) {
    return this.animal.attachments[name] ?? this.root.getObjectByName(name);
  }

  dispose(_defer?: DisposeLater) {
    if (this.disposed) return;
    this.disposed = true;
    this.root.removeFromParent();
    this.animal.dispose();
  }
}
