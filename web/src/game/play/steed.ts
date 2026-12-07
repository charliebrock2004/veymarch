/**
 * The hero's steed in the scene: a generated horse (procedural-animals, see engine/beast.ts) with a code-built saddle
 * and blanket, one merged mesh. It is only built and drawn while ridden, so it costs nothing on foot.
 */
import * as THREE from "three";
import { BeastActor, createBeast } from "../engine/beast";
import type { DisposeLater } from "../engine/dispose";
import { STEED_HEIGHT, SADDLE_Y } from "../data/steed";

/** The steed's build: a bay, one fixed seed, so the hero's horse is the same animal every time. */
const STEED = { species: "horse", variant: "bay", seed: 2 };

function saddleGeometry(blanket: number) {
  const parts: THREE.BufferGeometry[] = [];
  const colour = (g: THREE.BufferGeometry, hex: number) => {
    const c = new THREE.Color(hex);
    const n = g.getAttribute("position").count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return g.index ? g.toNonIndexed() : g;
  };
  // blanket, saddle seat, pommel and cantle
  parts.push(colour(new THREE.BoxGeometry(0.62, 0.04, 0.72).translate(0, -0.02, 0), blanket));
  parts.push(colour(new THREE.BoxGeometry(0.42, 0.08, 0.5).translate(0, 0.04, 0), 0x5a3a24));
  parts.push(colour(new THREE.BoxGeometry(0.2, 0.12, 0.08).translate(0, 0.1, 0.24), 0x4a2e1c));
  parts.push(colour(new THREE.BoxGeometry(0.36, 0.14, 0.06).translate(0, 0.11, -0.24), 0x4a2e1c));
  // stirrup straps
  parts.push(colour(new THREE.BoxGeometry(0.03, 0.42, 0.05).translate(0.3, -0.2, 0.02), 0x3a2416));
  parts.push(colour(new THREE.BoxGeometry(0.03, 0.42, 0.05).translate(-0.3, -0.2, 0.02), 0x3a2416));
  const merged = new THREE.BufferGeometry();
  let total = 0;
  for (const p of parts) total += p.getAttribute("position").count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let o = 0;
  for (const p of parts) {
    const n = p.getAttribute("position").count;
    pos.set(p.getAttribute("position").array as Float32Array, o * 3);
    nor.set(p.getAttribute("normal").array as Float32Array, o * 3);
    col.set(p.getAttribute("color").array as Float32Array, o * 3);
    o += n;
    p.dispose();
  }
  merged.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  merged.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return merged;
}

export class SteedBody {
  readonly group = new THREE.Group();
  private actor: BeastActor | null = null;
  private saddle: THREE.Mesh;
  private back: THREE.Object3D | undefined;
  private disposed = false;
  private tmp = new THREE.Vector3();
  /** Height of the saddle above the hooves this frame (it rises and falls with the gait). */
  seat = SADDLE_Y;

  constructor(blanket = 0x7a2a2a) {
    this.group.name = "steed";
    this.saddle = new THREE.Mesh(saddleGeometry(blanket), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.saddle.position.y = SADDLE_Y;
    this.group.add(this.saddle);
    createBeast(STEED.species, { seed: STEED.seed, variant: STEED.variant }).then((a) => this.wear(a), () => {});
  }

  get ready() {
    return !!this.actor;
  }

  private wear(a: BeastActor) {
    if (this.disposed) return a.dispose();
    a.fit(STEED_HEIGHT);
    this.group.add(a.root);
    this.actor = a;
    this.back = a.node("seat");
  }

  /** Pose the horse for a ground speed (m/s) and keep the saddle on its back. */
  update(dt: number, speed: number) {
    const a = this.actor;
    if (!a) return;
    a.drive(speed);
    a.pose("Idle", dt);
    if (this.back) {
      this.group.updateMatrixWorld(true);
      this.back.getWorldPosition(this.tmp);
      this.group.worldToLocal(this.tmp);
      // the back bone sits inside the body; the saddle rides on its top
      const y = THREE.MathUtils.clamp(this.tmp.y + 0.16, SADDLE_Y - 0.3, SADDLE_Y + 0.3);
      this.seat += (y - this.seat) * Math.min(1, dt * 20);
      this.saddle.position.set(this.tmp.x, this.seat, this.tmp.z);
    }
  }

  dispose(defer?: DisposeLater) {
    if (this.disposed) return;
    this.disposed = true;
    this.group.parent?.remove(this.group);
    this.actor?.dispose(defer);
    const kill = (r: { dispose: () => void }) => (defer ? defer(r) : r.dispose());
    kill(this.saddle.geometry);
    kill(this.saddle.material as THREE.Material);
  }
}
