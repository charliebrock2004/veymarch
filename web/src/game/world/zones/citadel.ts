import * as THREE from "three";
import { tag } from "../../engine/tag";
import { CACHE_DEFS } from "../../data/world.ts";
import { ZONES } from "../../data/zones.ts";
import { Batch, boxUV, merge, tint } from "../../engine/kit";
import { shaftTex } from "../../engine/textures";
import { rng } from "../../engine/noise";
import { zoneNodes } from "../nodes";
import { Frame, put, type Ctx, type Glow } from "../props";
import type { ZoneBuild, ZoneEnv } from "../zone";

/**
 * The Dead Citadel: a gate hall, a long nave of pillars and green braziers, and the Throne of
 * Femurs in a round hall where the spectral court kneels in a slow circle around the Grave King.
 * Local coordinates: x across (0 = centre line), z from the door (0) to the back passage (138).
 */
const X = ZONES.citadel.ox;
const V3 = THREE.Vector3;
const ARENA = { x: 0, z: 112, r: 19 };
const WALL_H = 12;

const inside = (lx: number, z: number) => {
  if (z < -2 || z > 138) return false;
  if (z < 30) return Math.abs(lx) < 9;
  if (z < 94) return Math.abs(lx) < 14;
  if (z <= 130) return Math.hypot(lx - ARENA.x, z - ARENA.z) < ARENA.r - 0.6 || Math.abs(lx) < 6;
  return Math.abs(lx) < 4;
};

export function buildCitadel(env: ZoneEnv): ZoneBuild {
  const { M, col } = env;
  const root = new THREE.Group();
  root.name = "citadel";
  const r = rng(15015);
  const groundAt = () => 0;
  const blocked = (x: number, z: number) => !inside(x - X, z);
  const ceiling = () => WALL_H;

  const batch = new Batch();
  const glows: Glow[] = [];
  const fires: THREE.Vector3[] = [];
  const lamps: THREE.Vector3[] = [];
  const smoke: THREE.Vector3[] = [];
  const ctx: Ctx = { batch, M, col, h: groundAt, glows, smoke, fires, lamps };
  const anchors: Record<string, THREE.Vector3> = {};
  const F = (lx: number, lz: number, rot = 0, y = 0) => new Frame(X + lx, y, lz, rot);
  const STONE = 0x4a4852;

  // floor and ceiling
  put(ctx, "flagstone", boxUV(44, 0.2, 146, 3, 3), F(0, 68), 0, -0.1, 0, 0, 0, 0, 0x6a6672, false);
  put(ctx, "stoneDark", boxUV(44, 0.4, 146, 4, 4), F(0, 68), 0, WALL_H + 0.2, 0, 0, 0, 0, 0x1a1a20, false);
  // walls: a wall from (x0,z0) to (x1,z1)
  const wall = (x0: number, z0: number, x1: number, z1: number, h = WALL_H) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.01) return;
    const rot = Math.atan2(x1 - x0, z1 - z0);
    put(ctx, "stoneDark", boxUV(1.2, h, len + 0.6, 3, 3), F((x0 + x1) / 2, (z0 + z1) / 2, rot), 0, h / 2, 0, 0, 0, 0, STONE);
  };
  for (const s of [-1, 1]) {
    wall(s * 9.6, -2, s * 9.6, 30);
    wall(s * 9.6, 30, s * 14.6, 30);
    wall(s * 14.6, 30, s * 14.6, 94);
    wall(s * 14.6, 94, s * 6.6, 94);
    wall(s * 4.6, 130, s * 4.6, 138.6);
  }
  wall(-9.6, -2.6, -2.2, -2.6);
  wall(2.2, -2.6, 9.6, -2.6);
  wall(-4.6, 138.6, 4.6, 138.6);
  // the round hall: segments of a ring, open to the nave and the back passage
  const N = 28;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2;
    const a1 = ((i + 1) / N) * Math.PI * 2;
    const x0 = ARENA.x + Math.sin(a0) * ARENA.r;
    const z0 = ARENA.z + Math.cos(a0) * ARENA.r;
    const x1 = ARENA.x + Math.sin(a1) * ARENA.r;
    const z1 = ARENA.z + Math.cos(a1) * ARENA.r;
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    if ((mz < ARENA.z && Math.abs(mx) < 7) || (mz > ARENA.z && Math.abs(mx) < 5)) continue;
    wall(x0, z0, x1, z1, WALL_H + 2);
  }
  // pillars and braziers down the nave
  for (let z = 36; z <= 90; z += 9) {
    for (const s of [-1, 1]) {
      const f = F(s * 9.5, z);
      put(ctx, "stoneDark", new THREE.CylinderGeometry(0.75, 0.9, WALL_H, 8), f, 0, WALL_H / 2, 0, 0, 0, 0, 0x55535e);
      put(ctx, "stoneDark", boxUV(2.2, 0.6, 2.2), f, 0, 0.3, 0, 0, 0, 0, 0x3a3842);
      col.circle(X + s * 9.5, z, 0.95);
      // tattered banners between the pillars
      put(ctx, "flat", new THREE.PlaneGeometry(1.8, 4.2, 1, 4), F(s * 14, z + 4.5, s > 0 ? -Math.PI / 2 : Math.PI / 2), 0, 7, 0, 0, 0, 0, 0x3a1a22, false);
    }
    const b = F(((z / 9) % 2 ? 1 : -1) * 12.2, z + 4.5);
    put(ctx, "metal", new THREE.CylinderGeometry(0.55, 0.3, 0.5, 8), b, 0, 1.3, 0, 0, 0, 0, 0x3a3a34);
    put(ctx, "metal", new THREE.CylinderGeometry(0.08, 0.12, 1.1, 5), b, 0, 0.55, 0, 0, 0, 0, 0x2a2a26);
    const p = b.at(0, 1.7, 0);
    glows.push({ x: p.x, y: p.y, z: p.z, size: 3.4, color: 0x6aff9a });
    lamps.push(p.clone());
    col.circle(p.x, p.z, 0.5);
  }
  // vaulting: capitals, pointed ribs across the nave, and a rotted runner down its middle
  for (let z = 36; z <= 90; z += 9) {
    for (const s of [-1, 1]) {
      const f = F(s * 9.5, z);
      put(ctx, "stoneDark", new THREE.CylinderGeometry(1.25, 0.78, 0.8, 8), f, 0, WALL_H - 2.6, 0, 0, 0, 0, 0x4a4852);
      put(ctx, "stoneDark", new THREE.TorusGeometry(0.86, 0.1, 5, 10), f, 0, 0.75, 0, Math.PI / 2, 0, 0, 0x4a4852);
      // one half of a pointed rib, rising from the capital to meet its twin at the ridge
      put(ctx, "stoneDark", boxUV(10.1, 0.55, 0.6, 3, 3), F(0, z), s * 4.75, WALL_H - 1.9, 0, 0, 0, s * -0.3, 0x55535e, false);
      // a skull niche in the outer wall behind each bay
      const n = F(s * 13.95, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      put(ctx, "flat", boxUV(1.3, 1.7, 0.12), n, 0, 2.3, 0, 0, 0, 0, 0x0c0c10, false);
      put(ctx, "stoneDark", boxUV(1.7, 0.22, 0.4), n, 0, 1.36, 0.1, 0, 0, 0, 0x55535e, false);
      put(ctx, "stoneDark", new THREE.TorusGeometry(0.66, 0.1, 4, 8, Math.PI), n, 0, 3.15, 0.08, 0, 0, 0, 0x55535e, false);
      for (let k = 0; k < 3; k++) put(ctx, "flat", new THREE.SphereGeometry(0.2, 7, 5), n, (k - 1) * 0.4, 1.66, 0.14, 0, 0, 0, 0xd9d0b8, false);
      put(ctx, "flat", new THREE.SphereGeometry(0.2, 7, 5), n, 0.2, 2.0, 0.14, 0, 0, 0, 0xcfc6ae, false);
    }
  }
  put(ctx, "flat", new THREE.PlaneGeometry(3.4, 60, 1, 1), F(0, 62), 0, 0.02, 0, -Math.PI / 2, 0, 0, 0x3a1218, false);
  for (const s of [-1, 1]) put(ctx, "flat", new THREE.PlaneGeometry(0.18, 60), F(s * 1.5, 62), 0, 0.03, 0, -Math.PI / 2, 0, 0, 0x8a6a2c, false);
  // a dressed plinth course and a dark cornice along the long walls
  for (const s of [-1, 1]) {
    put(ctx, "stoneDark", boxUV(0.5, 0.9, 64, 3, 3), F(s * 13.85, 62), 0, 0.45, 0, 0, 0, 0, 0x5c5a66, false);
    put(ctx, "stoneDark", boxUV(0.7, 0.5, 64, 3, 3), F(s * 13.8, 62), 0, WALL_H - 0.6, 0, 0, 0, 0, 0x34323a, false);
    put(ctx, "stoneDark", boxUV(0.4, 0.8, 32, 3, 3), F(s * 8.9, 14), 0, 0.4, 0, 0, 0, 0, 0x5c5a66, false);
  }

  // the gate hall: torches and a pair of kneeling stone kings
  for (const s of [-1, 1]) {
    for (let z = 6; z < 30; z += 8) {
      const f = F(s * 8.8, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      put(ctx, "metal", boxUV(0.12, 0.6, 0.12), f, 0, 2.6, 0.3, 0.4, 0, 0, 0x2a2a26);
      fires.push(f.at(0, 3.0, 0.45));
    }
    const k = F(s * 6, 22, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    put(ctx, "stoneGrey", boxUV(1.6, 1.0, 1.6), k, 0, 0.5, 0, 0, 0, 0, 0x6a6672);
    put(ctx, "stoneGrey", boxUV(1.0, 1.8, 0.9), k, 0, 1.9, 0, 0.3, 0, 0, 0x6a6672);
    put(ctx, "stoneGrey", new THREE.SphereGeometry(0.4, 8, 6), k, 0, 3.0, 0.3, 0, 0, 0, 0x6a6672);
    col.circle(X + s * 6, 22, 1.1);
  }
  // the Throne of Femurs
  {
    const f = F(0, 128, Math.PI);
    put(ctx, "stoneDark", boxUV(9, 1.2, 4), f, 0, 0.6, 0, 0, 0, 0, 0x3a3842);
    put(ctx, "flat", boxUV(2.4, 1.0, 1.8), f, 0, 1.7, 0.2, 0, 0, 0, 0xd8d0bc);
    for (let k = 0; k < 15; k++) {
      const a = (k / 14 - 0.5) * 2.4;
      put(ctx, "flat", new THREE.CylinderGeometry(0.12, 0.16, 4.5 + Math.cos(a) * 2, 5), f, Math.sin(a) * 1.8, 3.4, -0.8 - Math.cos(a) * 0.3, 0, 0, -a * 0.4, 0xe0d8c4);
    }
    put(ctx, "flat", new THREE.SphereGeometry(0.5, 8, 6), f, 0, 6.6, -1.0, 0, 0, 0, 0xe8e0cc);
    col.box(X, 128, 9, 4);
    const g = f.at(0, 7.5, -1);
    glows.push({ x: g.x, y: g.y, z: g.z, size: 8, color: 0x9affd0 });
  }
  // braziers ringing the arena
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = ARENA.x + Math.sin(a) * (ARENA.r - 2.2);
    const z = ARENA.z + Math.cos(a) * (ARENA.r - 2.2);
    const f = F(x, z);
    put(ctx, "metal", new THREE.CylinderGeometry(0.6, 0.35, 0.6, 8), f, 0, 1.4, 0, 0, 0, 0, 0x3a3a34);
    put(ctx, "metal", new THREE.CylinderGeometry(0.1, 0.14, 1.2, 5), f, 0, 0.6, 0, 0, 0, 0, 0x2a2a26);
    fires.push(f.at(0, 1.8, 0));
    col.circle(X + x, z, 0.6);
  }
  // ------------------------------------------------------------ dressing: windows, chains, crowns of candles, tombs
  /** everything lit by grave-fire (window glass, runes, candle flames), drawn unlit and additive */
  const fel: THREE.BufferGeometry[] = [];
  const felQuad = (w: number, h: number, f: Frame, lx: number, ly: number, lz: number, ry: number, color: number, flat = false) => {
    const g = new THREE.PlaneGeometry(w, h);
    if (flat) g.rotateX(-Math.PI / 2);
    g.rotateY(ry);
    g.translate(lx, ly, lz);
    g.applyMatrix4(f.m);
    tint(g, color);
    fel.push(g);
  };
  // tall lancet windows high in the nave walls, the glass sick green; light falls slanting through them
  const shaftSpots: [number, number, number][] = [];
  for (let z = 40.5; z <= 85.5; z += 9) {
    for (const s of [-1, 1]) {
      const f = F(s * 13.95, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
      // the frame: jambs, a pointed head of two leaning stones, a sill
      for (const j of [-1, 1]) put(ctx, "stoneDark", boxUV(0.3, 3.6, 0.5), f, j * 0.85, 7.6, 0.15, 0, 0, 0, 0x5c5a66);
      for (const j of [-1, 1]) put(ctx, "stoneDark", boxUV(1.15, 0.3, 0.5), f, j * 0.42, 9.65, 0.15, 0, 0, j * -0.75, 0x5c5a66);
      put(ctx, "stoneDark", boxUV(2.1, 0.25, 0.7), f, 0, 5.72, 0.25, 0, 0, 0, 0x5c5a66);
      // the glass in two lights and a mullion
      felQuad(0.62, 3.4, f, -0.36, 7.5, 0.06, 0, 0x2e7a50);
      felQuad(0.62, 3.4, f, 0.36, 7.5, 0.06, 0, 0x2e7a50);
      felQuad(0.7, 0.7, f, 0, 9.5, 0.06, Math.PI / 4, 0x3a9a64);
      put(ctx, "metal", boxUV(0.08, 3.6, 0.08), f, 0, 7.5, 0.1, 0, 0, 0, 0x1a1a1c, false);
      for (let k = 0; k < 4; k++) put(ctx, "metal", boxUV(1.4, 0.05, 0.05), f, 0, 6.2 + k * 0.85, 0.1, 0, 0, 0, 0x1a1a1c, false);
      const g = f.at(0, 7.6, 0.4);
      glows.push({ x: g.x, y: g.y, z: g.z, size: 2.4, color: 0x5ad890 });
      if (((z - 40.5) / 9) % 2 === (s > 0 ? 0 : 1)) shaftSpots.push([s * 13.6, z, s]);
      // a pilaster between the windows, so the long walls have a rhythm
      put(ctx, "stoneDark", boxUV(1.0, WALL_H - 1, 0.5), F(s * 13.75, z + 4.5, s > 0 ? -Math.PI / 2 : Math.PI / 2), 0, (WALL_H - 1) / 2, 0.15, 0, 0, 0, 0x524f5a);
    }
  }
  // iron crowns of candles hung on chains over the runner, every other bay
  for (let z = 40.5; z <= 85.5; z += 18) {
    const f = F(0, z);
    const cy = 6.6;
    put(ctx, "metal", new THREE.TorusGeometry(1.5, 0.07, 5, 18), f, 0, cy, 0, Math.PI / 2, 0, 0, 0x2a2a28, false);
    put(ctx, "metal", new THREE.TorusGeometry(0.9, 0.05, 5, 14), f, 0, cy - 0.35, 0, Math.PI / 2, 0, 0, 0x2a2a28, false);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      // chain links up to the vault
      for (let l = 0; l < 7; l++)
        put(ctx, "metal", new THREE.TorusGeometry(0.09, 0.025, 4, 6), f, Math.cos(a) * 1.5 * (1 - l / 7), cy + 0.25 + l * ((WALL_H - cy - 0.6) / 7), Math.sin(a) * 1.5 * (1 - l / 7), 0, (l % 2) * Math.PI / 2 + a, 0, 0x2a2a28, false);
    }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const x = Math.cos(a) * 1.5;
      const zz = Math.sin(a) * 1.5;
      put(ctx, "flat", new THREE.CylinderGeometry(0.05, 0.06, 0.32, 5), f, x, cy + 0.2, zz, 0, 0, 0, 0xd8d0b8, false);
      const p = f.at(x, cy + 0.44, zz);
      const fl = new THREE.SphereGeometry(0.06, 5, 4);
      fl.scale(1, 1.8, 1);
      fl.translate(p.x, p.y, p.z);
      tint(fl, 0x8affb0);
      fel.push(fl);
    }
    const c = f.at(0, cy + 0.3, 0);
    glows.push({ x: c.x, y: c.y, z: c.z, size: 4.2, color: 0x7affb0 });
    lamps.push(c.clone());
  }
  // tombs in the gate hall: lids carved with the dead, and the drift of bones they could not hold
  for (const s of [-1, 1])
    for (const z of [9, 15]) {
      const f = F(s * 6.6, z, Math.PI / 2);
      put(ctx, "stoneGrey", boxUV(2.4, 0.95, 1.1), f, 0, 0.48, 0, 0, 0, 0, 0x5e5a66);
      put(ctx, "stoneGrey", boxUV(2.6, 0.18, 1.3), f, 0, 1.03, 0, 0, 0, 0, 0x6a6672);
      // the effigy on the lid: a body, a head on a stone pillow, hands folded on a sword
      put(ctx, "stoneGrey", boxUV(1.5, 0.22, 0.5), f, -0.1, 1.23, 0, 0, 0, 0, 0x76727e);
      put(ctx, "stoneGrey", new THREE.SphereGeometry(0.17, 7, 5), f, 0.85, 1.32, 0, 0, 0, 0, 0x76727e);
      put(ctx, "metal", boxUV(1.2, 0.04, 0.08), f, -0.2, 1.37, 0, 0, 0, 0, 0x4a4a46, false);
      if (z === 15) put(ctx, "stoneGrey", boxUV(2.6, 0.18, 1.3), f, -0.3, 0.2, 0.6, 0.5, 0.25, 0.1, 0x5a5662); // a lid pushed off, from the inside
      col.box(X + s * 6.6, z, 1.2, 2.6);
    }
  // the arena: a ring of runes round the throne room floor, a broken circle of flags within it
  {
    const f = F(ARENA.x, ARENA.z);
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const rr = ARENA.r - 5.2;
      felQuad(0.34, 0.7, f, Math.sin(a) * rr, 0.035, Math.cos(a) * rr, a, k % 5 === 0 ? 0x5ae890 : 0x2a9a5a, true);
    }
    put(ctx, "stoneDark", new THREE.TorusGeometry(ARENA.r - 5.2, 0.5, 3, 48), f, 0, -0.18, 0, Math.PI / 2, 0, 0, 0x2a2830, false);
    put(ctx, "stoneDark", new THREE.TorusGeometry(ARENA.r - 4.1, 0.12, 3, 48), f, 0, 0.0, 0, Math.PI / 2, 0, 0, 0x6a6672, false);
    // skulls heaped at the foot of the round wall between the braziers
    for (let i = 0; i < 90; i++) {
      const a = r() * Math.PI * 2;
      const rr = ARENA.r - 1.0 - r() * r() * 2.2;
      const x = Math.sin(a) * rr;
      const zz = Math.cos(a) * rr;
      if ((zz < 0 && Math.abs(x) < 7) || (zz > 0 && Math.abs(x) < 5)) continue;
      put(ctx, "flat", new THREE.SphereGeometry(0.19, 7, 5), f, x, Math.max(0.15, 0.5 - (ARENA.r - 1 - rr) * 0.15) + r() * 0.2, zz, r() * 0.6, r() * 6, 0, r() < 0.3 ? 0xbfb6a0 : 0xd6ccb4, false);
    }
  }
  // cobweb sheets in the upper corners of the gate hall
  for (const s of [-1, 1])
    for (const z of [0.2, 29.6]) {
      const g = new THREE.BufferGeometry();
      const sx = s * 9.0;
      const dz = z < 10 ? 1 : -1;
      g.setAttribute("position", new THREE.Float32BufferAttribute([X + sx, WALL_H - 0.2, z, X + sx - s * 2.6, WALL_H - 0.2, z, X + sx, WALL_H - 0.2, z + dz * 2.6, X + sx, WALL_H - 3.0, z], 3));
      g.setIndex([0, 1, 3, 0, 3, 2, 1, 2, 3, 3, 1, 0, 2, 3, 0, 3, 2, 1]);
      g.computeVertexNormals();
      put(ctx, "flat", g, new Frame(0, 0, 0, 0), 0, 0, 0, 0, 0, 0, 0x8a8a90, false);
    }
  const caches = CACHE_DEFS.filter((c) => c.zone === "citadel");
  for (const c of caches) anchors["cache_" + c.id] = new V3(X + c.x, 0, c.z);
  anchors.arrive = new V3(X, 0, 4);
  anchors.throne = new V3(X, 0, 112);
  // bones in drifts along the walls
  for (let i = 0; i < 140; i++) {
    const z = r() * 92;
    const half = z < 30 ? 8.6 : 13.6;
    const x = (r() < 0.5 ? -1 : 1) * (half - r() * 1.4);
    put(ctx, "flat", new THREE.CylinderGeometry(0.05, 0.06, 0.6 + r() * 0.4, 4), F(x, z, r() * 6), 0, 0.06, 0, Math.PI / 2, 0, 0, 0xd8d0bc, false);
  }

  batch.build(root);
  const felMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  {
    const m = tag(new THREE.Mesh(merge(fel), felMat), "fx");
    m.renderOrder = 2;
    root.add(m);
  }
  // the light from the lancets, falling slanting across the nave
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex(), color: 0x6ad89a, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  {
    const parts: THREE.BufferGeometry[] = [];
    for (const [sx, z, s] of shaftSpots) {
      const g = new THREE.CylinderGeometry(0.7, 1.9, 13, 10, 1, true);
      g.translate(0, -6.5, 0);
      g.applyMatrix4(new THREE.Matrix4().compose(new V3(X + sx, 8.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, -s * 0.62)), new V3(1, 1, 1)));
      parts.push(g);
    }
    if (parts.length) {
      const m = tag(new THREE.Mesh(merge(parts.map((g) => tint(g, 0xffffff))), shaftMat), "fx");
      m.renderOrder = 3;
      root.add(m);
    }
  }
  const nodes = zoneNodes(M, root, col, "citadel", groundAt);

  // the spectral court: kneeling ghosts that circle the throne room slowly
  const court = new THREE.Group();
  court.position.set(X + ARENA.x, 0, ARENA.z);
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9ad8c8, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
  // a kneeling courtier in a long robe: shoulders bowed, the hem pooled on the floor, a hood
  const body = new THREE.LatheGeometry([
    new THREE.Vector2(0.62, 0), new THREE.Vector2(0.55, 0.12), new THREE.Vector2(0.42, 0.45), new THREE.Vector2(0.34, 0.85),
    new THREE.Vector2(0.36, 1.1), new THREE.Vector2(0.26, 1.28), new THREE.Vector2(0.01, 1.32),
  ], 10);
  const head = new THREE.SphereGeometry(0.25, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.7);
  head.scale(1, 1.15, 1.1);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const g = new THREE.Group();
    const b = tag(new THREE.Mesh(body, ghostMat), "actor");
    b.position.y = 0.65;
    const h = tag(new THREE.Mesh(head, ghostMat), "actor");
    h.position.set(0, 1.42, 0.2);
    h.rotation.x = 0.5;
    b.position.y = 0;
    b.rotation.x = 0.18;
    g.add(b, h);
    g.position.set(Math.sin(a) * (ARENA.r - 4), 0, Math.cos(a) * (ARENA.r - 4));
    g.rotation.y = a + Math.PI;
    court.add(g);
  }
  root.add(court);

  const regionAt = (_x: number, z: number) => (z < 30 ? "gatehall" : z < 94 ? "nave" : "throne");
  const regions: Record<string, [string, string]> = {
    gatehall: ["The Gate Hall", "Two stone kings, kneeling"],
    nave: ["The Nave of the Dead", "Green fire, and the sound of marching"],
    throne: ["The Throne of Femurs", "The court kneels. The king does not."],
  };
  const update = (_dt: number, t: number) => {
    court.rotation.y = t * 0.05;
    ghostMat.opacity = 0.22 + Math.sin(t * 1.3) * 0.08;
    court.children.forEach((g, i) => (g.position.y = Math.sin(t * 0.8 + i) * 0.15 + 0.2));
  };

  return {
    root,
    groundAt,
    blocked,
    surfaceAt: () => "stone",
    regionAt,
    regions,
    ceiling,
    fires,
    lamps,
    glows,
    smoke,
    nodes,
    anchors,
    update,
    fog: { color: 0x141820, density: 0.03 },
  };
}
