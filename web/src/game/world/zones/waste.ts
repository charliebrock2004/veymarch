import * as THREE from "three";
import { tag } from "../../engine/tag";
import { CACHE_DEFS } from "../../data/world.ts";
import { ZONES } from "../../data/zones.ts";
import { Batch, boxUV, grassGeo, merge, rockGeo, tint, treeGeo, watery } from "../../engine/kit";
import { fbm, noise2, rng, smoothstep } from "../../engine/noise";
import { glowTex, waterNormalTex } from "../../engine/textures";
import { buildFieldTerrain } from "../../engine/terrain";
import type { NpcDef, Stop } from "../../play/npcs";
import { zoneNodes } from "../nodes";
import { Frame, put, type Ctx, type Glow } from "../props";
import type { ZoneBuild, ZoneEnv } from "../zone";

/**
 * The Undead Wasteland (design bible 6.4): ash that is not snow, a dead river crossed by a causeway
 * of ribs, the village of the unburied to the west, three necromancer towers, Brother Caldus's camp,
 * and the bone gate of the Dead Citadel at the north end of the ash road.
 */
const X = ZONES.waste.ox;
const V3 = THREE.Vector3;
const CAMP = { x: -26, z: -100 };
const VILLAGE = { x: -72, z: -38 };
const GATE = { x: 0, z: 132 };
const TOWERS = [
  { x: 100, z: -76 },
  { x: -100, z: 76 },
  { x: 96, z: 102 },
];
const roadX = (z: number) => Math.sin(z * 0.03) * 5 * (1 - smoothstep(110, 135, Math.abs(z)));
const riverZ = (x: number) => 20 + Math.sin(x * 0.03) * 8;

const S = (x: number, z: number, wait: number, face?: number): Stop => ({ x: X + x, z, wait, act: "none", face });

export const WASTE_NPCS: NpcDef[] = [
  {
    id: "caldus", name: "Brother Caldus", role: "Priest of the last rites",
    look: { skin: 0xc8a888, hair: 0x9a9690, hairStyle: "hood", shirt: 0x5a5448, coat: 0x2e2a26, coatLong: true, trousers: 0x2a2620, boots: 0x1c1814, belt: 0xc8a040, frame: 1.0, height: 1.76 },
    stops: [S(-28, -104, 24, 0.4), S(-33, -101, 10, -1.2), S(-22, -97, 12, 2.6)],
    night: "stay",
    speed: 0.7,
    zone: "waste",
    lines: [
      "Speak softly. They hear names, and they come to them.",
      "I bury what will stay buried. The rest I name, and hope.",
      "The towers call the dead up faster than I can put them down. Break the towers.",
      "Tallow and grave dust. Bring me those and the censer will keep burning.",
      "The king in the Citadel was a good king once. That is the worst kind of dead.",
    ],
    after: { flag: "grave_king", lines: ["Silence. Real silence. I had forgotten its weight.", "The salt road runs south-west from here. Whatever that shard wants, it wants it there."] },
  },
];

export function buildWaste(env: ZoneEnv): ZoneBuild {
  const { M, col } = env;
  const root = new THREE.Group();
  root.name = "waste";
  const r = rng(13013);
  const B = ZONES.waste.bounds;

  const heightLocal = (x: number, z: number) => {
    let h = (fbm(x * 0.018, z * 0.018, 3) - 0.5) * 4 + noise2(x * 0.11, z * 0.11) * 0.35;
    const chan = 1 - smoothstep(6, 13, Math.abs(z - riverZ(x)));
    const causeway = 1 - smoothstep(4, 7, Math.abs(x - roadX(z)));
    h -= chan * 3.4 * (1 - causeway);
    const road = 1 - smoothstep(3, 7, Math.abs(x - roadX(z)));
    h = h * (1 - road * 0.85) + road * 0.15;
    h += smoothstep(B.maxX - 20, B.maxX + 10, Math.abs(x)) * 14;
    h += smoothstep(B.minZ + 18, B.minZ - 10, z) * 8 * (1 - road);
    h += smoothstep(GATE.z + 6, GATE.z + 30, z) * 18 * (1 - smoothstep(3, 8, Math.abs(x)) * 0.0);
    return h;
  };
  const cc = {
    ash: new THREE.Color(0x8f897e), dark: new THREE.Color(0x4c4842), road: new THREE.Color(0x3a3631), bed: new THREE.Color(0x1e2220),
    pale: new THREE.Color(0xb4aea2), rust: new THREE.Color(0x7a5e48), scorch: new THREE.Color(0x2c2826), blight: new THREE.Color(0x4a5a46),
  };
  const tc = new THREE.Color();
  /** 0..1, how close to a necromancer tower (the ground there is burned and green-sick) */
  const towerNear = (x: number, z: number) => TOWERS.reduce((m, t) => Math.max(m, 1 - smoothstep(6, 30, Math.hypot(x - t.x, z - t.z))), 0);
  const terrain = buildFieldTerrain({
    ox: X,
    bounds: { minX: B.minX - 30, maxX: B.maxX + 30, minZ: B.minZ - 30, maxZ: B.maxZ + 40 },
    step: 3,
    sample: (x, z) => {
      const h = heightLocal(x, z);
      const path = 1 - smoothstep(2.5, 4.5, Math.abs(x - roadX(z)));
      tc.copy(cc.ash).lerp(cc.dark, fbm(x * 0.05, z * 0.05, 2) * 0.8);
      // pale wind-drifted ash on the rises, rust where old iron bled into it, burned black in patches
      tc.lerp(cc.pale, smoothstep(0.55, 0.75, fbm(x * 0.03 + 7, z * 0.03 - 3, 3)) * 0.7);
      tc.lerp(cc.rust, smoothstep(0.58, 0.72, fbm(x * 0.07 - 11, z * 0.07 + 5, 2)) * 0.45);
      tc.lerp(cc.scorch, smoothstep(0.62, 0.78, fbm(x * 0.045 + 31, z * 0.045 + 17, 3)) * 0.8);
      const tn = towerNear(x, z);
      if (tn > 0) tc.lerp(cc.scorch, tn * 0.6).lerp(cc.blight, tn * tn * 0.5);
      if (h < -1) tc.lerp(cc.bed, smoothstep(-1, -3, h));
      // a dark wet line where the dead river's water meets the bank
      const bank = Math.abs(z - riverZ(x));
      tc.multiplyScalar(1 - (1 - smoothstep(5, 9, bank)) * smoothstep(3, 5, bank) * 0.35);
      tc.lerp(cc.road, path * 0.85);
      tc.multiplyScalar(0.88 + noise2(x * 0.5, z * 0.5) * 0.24);
      return { h, color: tc.clone(), path };
    },
  });
  root.add(terrain.mesh);
  const groundAt = (x: number, z: number) => terrain.heightAt(x, z);
  const H = (lx: number, lz: number) => groundAt(X + lx, lz);

  const batch = new Batch();
  const glows: Glow[] = [];
  const fires: THREE.Vector3[] = [];
  const lamps: THREE.Vector3[] = [];
  const smoke: THREE.Vector3[] = [];
  const ctx: Ctx = { batch, M, col, h: groundAt, glows, smoke, fires, lamps };
  const anchors: Record<string, THREE.Vector3> = {};
  const F = (lx: number, lz: number, rot = 0, y = H(lx, lz)) => new Frame(X + lx, y, lz, rot);
  const cacheDefs = CACHE_DEFS.filter((c) => c.zone === "waste");
  const busy = (x: number, z: number, pad = 0) =>
    Math.abs(x - roadX(z)) < 7 + pad ||
    Math.hypot(x - CAMP.x, z - CAMP.z) < 16 + pad ||
    Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 24 + pad ||
    Math.hypot(x - GATE.x, z - GATE.z) < 16 + pad ||
    TOWERS.some((t) => Math.hypot(x - t.x, z - t.z) < 12 + pad) ||
    cacheDefs.some((c) => Math.hypot(x - c.x, z - c.z) < 3 + pad);

  // ------------------------------------------------------------ dead trees and grey rock
  const trunks = [0, 1, 2, 3, 4, 5].map((i) => tint(treeGeo(i % 2 ? "oak" : "beech", 300 + i).trunk, 0x6a645c));
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * (B.maxX - B.minX - 20);
    const z = B.minZ + 10 + r() * (B.maxZ - B.minZ - 30);
    if (busy(x, z) || Math.abs(z - riverZ(x)) < 9) continue;
    const s = 0.6 + r() * 0.5;
    put(ctx, "bark", trunks[i % trunks.length].clone(), F(x, z, r() * 6, H(x, z) - 0.2), 0, 0, 0, (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2, 0xffffff);
    col.circle(X + x, z, 0.5 * s + 0.2);
  }
  for (let i = 0; i < 120; i++) {
    const x = (r() - 0.5) * (B.maxX - B.minX);
    const z = B.minZ + r() * (B.maxZ - B.minZ);
    if (busy(x, z, -2)) continue;
    const s = 0.5 + r() * 1.8;
    put(ctx, "flat", rockGeo(i * 13 + 5, false, 0x77736b).scale(s, s * 0.7, s), F(x, z, r() * 6, H(x, z) - 0.25 * s), 0, 0, 0, 0, 0, 0, 0xffffff);
    if (s > 1) col.circle(X + x, z, s * 0.7);
  }

  // ------------------------------------------------------------ the field of the fallen: bones, cairns, broken spears, toppled columns
  const BONE = 0xd9d0b8;
  for (let i = 0; i < 260; i++) {
    const x = (r() - 0.5) * (B.maxX - B.minX - 12);
    const z = B.minZ + 6 + r() * (B.maxZ - B.minZ - 16);
    if (busy(x, z, -4)) continue;
    const f = F(x, z, r() * 6, H(x, z));
    const k = r();
    if (k < 0.3) {
      // a skull, half sunk, and a scatter of long bones
      put(ctx, "flat", new THREE.SphereGeometry(0.17, 7, 5), f, 0, 0.1, 0, 0, 0, 0, BONE, false);
      put(ctx, "flat", new THREE.BoxGeometry(0.16, 0.1, 0.14), f, 0, 0.03, 0.13, 0, 0, 0, 0xc4baa2, false);
      for (let b = 0; b < 3; b++) put(ctx, "flat", new THREE.CylinderGeometry(0.03, 0.04, 0.5 + r() * 0.4, 5), f, (r() - 0.5) * 1.6, 0.04, (r() - 0.5) * 1.6, Math.PI / 2, r() * 6, 0, BONE, false);
    } else if (k < 0.5) {
      // a rib cage standing out of the ash
      for (let b = 0; b < 5; b++) put(ctx, "flat", new THREE.TorusGeometry(0.34 - Math.abs(b - 2) * 0.04, 0.025, 4, 9, Math.PI), f, 0, 0, (b - 2) * 0.17, 0, 0, 0, BONE, false);
      put(ctx, "flat", new THREE.CylinderGeometry(0.035, 0.035, 0.95, 5), f, 0, 0.33, 0, Math.PI / 2, 0, 0, 0xc4baa2, false);
    } else if (k < 0.72) {
      // a spear driven in where its bearer fell, a rag still on it
      const lean = (r() - 0.5) * 0.7;
      put(ctx, "planksDark", boxUV(0.06, 2.3, 0.06), f, 0, 1.0, 0, lean, 0, lean * 0.6, 0x3e342c);
      put(ctx, "metal", new THREE.ConeGeometry(0.07, 0.34, 5), f, lean * -0.7, 2.2, lean * 1.1, lean, 0, lean * 0.6, 0x6a6a70, false);
      if (r() < 0.5) put(ctx, "flat", new THREE.PlaneGeometry(0.5, 0.34, 2, 1), f, 0.27, 1.75, lean * 0.8, 0, 0, 0.15, r() < 0.5 ? 0x5a1e22 : 0x3a3a48, false);
    } else if (k < 0.86) {
      // a cairn over someone who had a friend left
      for (let b = 0; b < 6; b++) {
        const s2 = 0.34 - b * 0.035;
        put(ctx, "flat", rockGeo(i * 7 + b, false, 0x6c6860).scale(s2, s2 * 0.7, s2), f, (r() - 0.5) * 0.5 * (1 - b / 6), b * 0.13, (r() - 0.5) * 0.5 * (1 - b / 6), 0, r() * 6, 0, 0xffffff);
      }
    } else if (k < 0.95) {
      // a leaning headstone
      put(ctx, "stoneGrey", boxUV(0.6, 1.0, 0.16), f, 0, 0.42, 0, (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.3, 0x77736b);
      put(ctx, "stoneGrey", new THREE.CylinderGeometry(0.3, 0.3, 0.16, 8, 1, false, 0, Math.PI), f, 0, 0.9, 0, Math.PI / 2, Math.PI / 2, 0, 0x77736b);
    } else {
      // a fallen column in drums
      for (let b = 0; b < 3; b++) put(ctx, "stoneGrey", new THREE.CylinderGeometry(0.5, 0.5, 1.3, 9), f, b * 1.45 + (r() - 0.5) * 0.2, 0.42, (r() - 0.5) * 0.5, Math.PI / 2, 0, Math.PI / 2 + (r() - 0.5) * 0.3, 0x8a867e);
      put(ctx, "stoneGrey", boxUV(1.4, 0.5, 1.4), f, -1.3, 0.2, 0, 0, 0.3, 0.1, 0x8a867e);
      col.circle(X + x, z, 0.9);
    }
  }
  // dead, colourless grass in drifts
  const deadGrass = grassGeo(77, 12, 0.42);
  {
    // drain the green out of the blades but keep their root-to-tip shading
    const c = deadGrass.getAttribute("color");
    for (let i = 0; i < c.count; i++) {
      const l = (c.getX(i) + c.getY(i) + c.getZ(i)) / 3;
      c.setXYZ(i, l * 0.98, l * 0.9, l * 0.72);
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = (r() - 0.5) * (B.maxX - B.minX - 8);
    const z = B.minZ + 4 + r() * (B.maxZ - B.minZ - 10);
    if (Math.abs(x - roadX(z)) < 4.5 || fbm(x * 0.09, z * 0.09, 2) < 0.48) continue;
    const s2 = 0.7 + r() * 0.7;
    put(ctx, "grass", deadGrass.clone().scale(s2, s2, s2), F(x, z, r() * 6, H(x, z) - 0.03), 0, 0, 0, 0, 0, 0, 0xffffff, false);
  }

  // ------------------------------------------------------------ the rib causeway over the dead river
  // the bones of something enormous: ribs that taper to sharp tips, a vertebra for every pair,
  // and the skull lying where it fell, half sunk in the far bank. Old bone: ivory at the crown,
  // grey-brown where the ash and the river have stained it.
  const boneShade = (y0: number, y1: number, base = 0xe2d8bf) => {
    const c = new THREE.Color(base);
    const stain = new THREE.Color(0x6a6052);
    const out = new THREE.Color();
    return (x: number, y: number, z: number) => {
      const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)));
      const n = noise2(x * 1.7 + z * 0.9, y * 2.3);
      return out.copy(stain).lerp(c, smoothstep(0, 0.75, t) * (0.82 + n * 0.18));
    };
  };
  {
    const zr = riverZ(roadX(20));
    const ry = H(roadX(zr), zr) - 0.3;
    for (let k = -4; k <= 4; k++) {
      const z = zr + k * 2.6;
      const rx = roadX(z);
      const R0 = 4.6 - Math.abs(k) * 0.2;
      // each rib is a tapering arc in segments, tips driven into the ash
      for (const side of [-1, 1]) {
        const segs = 9;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * (Math.PI / 2);
          const a1 = ((i + 1) / segs) * (Math.PI / 2);
          const p0 = new V3(side * Math.cos(a0) * R0 * 1.02, Math.sin(a0) * R0 * 1.08, 0);
          const p1 = new V3(side * Math.cos(a1) * R0 * 1.02, Math.sin(a1) * R0 * 1.08, 0);
          const len = p0.distanceTo(p1);
          const rad0 = 0.07 + (i / segs) * 0.2;
          const rad1 = 0.07 + ((i + 1) / segs) * 0.2;
          const g = new THREE.CylinderGeometry(rad1, rad0, len + 0.04, 6, 1);
          tint(g, boneShade(-len / 2, len / 2));
          const mid = p0.clone().add(p1).multiplyScalar(0.5);
          const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) - Math.PI / 2;
          // re-tint by world height after placing: darker low down
          put(ctx, "flat", g, F(rx, z, 0, ry), mid.x, mid.y, mid.z, 0, 0, ang, 0xffffff);
        }
      }
      col.circle(X + rx - 4.4, z, 0.35);
      col.circle(X + rx + 4.4, z, 0.35);
      // the vertebra this pair hangs from: a body and a blade of spine above it
      const vf = F(rx, z, 0, ry + R0 * 1.08);
      const vb = new THREE.CylinderGeometry(0.62, 0.62, 1.5, 9);
      tint(vb, boneShade(-0.6, 0.6, 0xd8ceb4));
      put(ctx, "flat", vb, vf, 0, 0.1, 0, Math.PI / 2, 0, 0, 0xffffff);
      const sp = new THREE.ConeGeometry(0.32, 1.6 - Math.abs(k) * 0.08, 5);
      tint(sp, boneShade(-0.8, 0.8, 0xe6dcc4));
      put(ctx, "flat", sp, vf, 0, 1.2, 0, -0.25, 0, 0, 0xffffff);
    }
    // the skull: a long, heavy brow, empty sockets, a jaw lying open on the bank
    const sx = roadX(zr + 15) + 9.5;
    const sz = zr + 15;
    const sf = F(sx, sz, 0.5, H(sx, sz) - 0.8);
    const cran = new THREE.SphereGeometry(2.4, 14, 10);
    cran.scale(1, 0.78, 1.5);
    tint(cran, boneShade(-1.6, 1.8));
    put(ctx, "flat", cran, sf, 0, 1.2, 0, 0.15, 0, 0.1, 0xffffff);
    const snout = new THREE.CylinderGeometry(0.9, 1.6, 3.4, 8);
    tint(snout, boneShade(-1.5, 1.5, 0xd6ccb2));
    put(ctx, "flat", snout, sf, 0, 0.6, -3.0, Math.PI / 2 - 0.2, 0, 0, 0xffffff);
    const jaw = new THREE.BoxGeometry(2.4, 0.5, 4.4);
    tint(jaw, boneShade(-0.3, 0.3, 0xcfc4a8));
    put(ctx, "flat", jaw, sf, 0.3, -0.3, -2.4, 0.25, 0.1, 0.05, 0xffffff);
    for (const side of [-1, 1]) {
      put(ctx, "flat", new THREE.SphereGeometry(0.62, 8, 6), sf, side * 1.15, 1.75, -1.3, 0, 0, 0, 0x0c0b0a, false);
      // horns, curling back
      const horn = new THREE.ConeGeometry(0.45, 3.6, 7);
      tint(horn, boneShade(-1.8, 1.8, 0xb8ac90));
      put(ctx, "flat", horn, sf, side * 1.9, 2.8, 1.0, -0.9, 0, side * -0.6, 0xffffff);
      for (let t = 0; t < 4; t++) {
        const tooth = new THREE.ConeGeometry(0.12, 0.6, 4);
        put(ctx, "flat", tooth, sf, side * (0.55 + t * 0.12), -0.15, -4.2 + t * 0.55, Math.PI, 0, 0, 0xe8e0cc, false);
      }
    }
    col.circle(X + sx, sz, 3.2);
  }

  // ------------------------------------------------------------ the dead river: black water, still as glass
  {
    const x0 = B.minX - 30;
    const x1 = B.maxX + 30;
    const n = Math.ceil((x1 - x0) / 3);
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    // the surface sits a little above the deepest point of each cross-section; under the raised
    // causeway that point is the road, so those columns take the level of the water either side
    const ys: (number | null)[] = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + (i / n) * (x1 - x0);
      const zc = riverZ(x);
      if (Math.abs(x - roadX(zc)) < 10) { ys.push(null); continue; }
      let lo = Infinity;
      for (let dz = -6; dz <= 6; dz += 1.5) lo = Math.min(lo, H(x, zc + dz));
      ys.push(lo + 0.5);
    }
    for (let i = 0; i <= n; i++) {
      if (ys[i] !== null) continue;
      let a = i, b = i;
      while (a > 0 && ys[a] === null) a--;
      while (b < n && ys[b] === null) b++;
      const ya = ys[a] ?? ys[b] ?? -1.5, yb = ys[b] ?? ys[a] ?? -1.5;
      ys[i] = ya + ((yb - ya) * (i - a)) / (b - a || 1);
    }
    for (let i = 0; i <= n; i++) {
      const x = x0 + (i / n) * (x1 - x0);
      const zc = riverZ(x);
      const y = ys[i] as number;
      for (const dz of [-11, 11]) {
        pos.push(X + x, y, zc + dz);
        uv.push(x / 6, (zc + dz) / 6);
      }
      if (i < n) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const wt = waterNormalTex().clone();
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    wt.needsUpdate = true;
    const mat = watery(new THREE.MeshPhongMaterial({
      color: 0x141a18,
      specular: 0x000000,
      shininess: 10,
      normalMap: wt,
      normalScale: new THREE.Vector2(0.001, 0.001),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }), { flow: [0.01, 0.02], scale: 0.6, murk: 0.35 });
    const water = tag(new THREE.Mesh(g, mat), "water");
    water.renderOrder = 1;
    water.name = "water";
    root.add(water);
  }

  // ------------------------------------------------------------ the village of the unburied: roofless walls
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const cx = VILLAGE.x + Math.cos(a) * 15;
    const cz = VILLAGE.z + Math.sin(a) * 13;
    const w = 5 + r() * 2;
    const d = 4 + r() * 2;
    const rot = -a + Math.PI / 2;
    const f = F(cx, cz, rot, H(cx, cz) - 0.3);
    const hh = 1.4 + r() * 2;
    put(ctx, "stoneGrey", boxUV(w, hh, 0.4), f, 0, hh / 2, -d / 2, 0, 0, 0, 0x8a867e);
    put(ctx, "stoneGrey", boxUV(0.4, hh * 0.7, d), f, -w / 2, hh * 0.35, 0, 0, 0, 0, 0x8a867e);
    put(ctx, "stoneGrey", boxUV(w * 0.4, hh * 0.5, 0.4), f, w * 0.3, hh * 0.25, d / 2, 0, 0, 0, 0x8a867e);
    put(ctx, "planksDark", boxUV(w * 0.8, 0.12, 0.3), f, 0.3, hh * 0.9, 0, 0.4, 0.2, 0.1, 0x5a5048);
    const p = f.at(0, 0, -d / 2);
    col.box(p.x, p.z, w, 0.5, rot);
    const q = f.at(-w / 2, 0, 0);
    col.box(q.x, q.z, 0.5, d, rot);
    // the unmarked graves
    for (let g = 0; g < 3; g++) {
      const gf = F(cx + (r() - 0.5) * 6, cz + d + 1 + r() * 2, r() * 0.4);
      put(ctx, "flat", new THREE.BoxGeometry(0.9, 0.25, 1.9), gf, 0, 0.1, 0, 0, 0, 0, 0x5a554c);
      put(ctx, "planksDark", boxUV(0.12, 1.0, 0.1), gf, 0, 0.5, -0.9, 0, 0, (r() - 0.5) * 0.4, 0x6a6058);
    }
  }

  // ------------------------------------------------------------ necromancer towers: green fire on top
  /** everything lit by the towers' fel-fire, drawn unlit in one mesh */
  const fel: THREE.BufferGeometry[] = [];
  for (const t of TOWERS) {
    const f = F(t.x, t.z, 0, H(t.x, t.z) - 0.5);
    put(ctx, "stoneDark", new THREE.CylinderGeometry(3.2, 4.2, 16, 9), f, 0, 8, 0, 0, 0, 0, 0x5a5862);
    put(ctx, "stoneDark", new THREE.CylinderGeometry(4.4, 3.4, 1.4, 9), f, 0, 16.4, 0, 0, 0, 0, 0x4a4852);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      put(ctx, "stoneDark", boxUV(0.8, 1.6, 0.8), f, Math.cos(a) * 4, 17.8, Math.sin(a) * 4, 0, a, 0, 0x4a4852);
    }
    put(ctx, "flat", boxUV(1.2, 2.2, 0.2), f, 0, 1.1, 4.0, 0, 0, 0, 0x0a0a0a, false);
    // a stair-band spiralling up the drum, and buttresses at the foot
    for (let k = 0; k < 22; k++) {
      const a = k * 0.62;
      const y = 1.2 + k * 0.68;
      const rr = 4.15 - (y / 16) * 1.0;
      put(ctx, "stoneDark", boxUV(1.3, 0.24, 0.7), f, Math.cos(a) * rr, y, Math.sin(a) * rr, 0, -a, 0, 0x3a3842);
    }
    for (let k = 0; k < 5; k++) {
      // offset so none stands in front of the door (local +z, angle π/2)
      const a = (k / 5) * Math.PI * 2 + 0.95;
      put(ctx, "stoneDark", boxUV(1.0, 5.5, 2.2), f, Math.cos(a) * 4.4, 2.2, Math.sin(a) * 4.4, 0, -a, 0.12, 0x46444e);
    }
    // lit slits, the green fire showing through the stone all the way up
    for (let lv = 0; lv < 4; lv++)
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + lv * 0.9;
        const y = 4 + lv * 3.2;
        const rr = 4.2 - (y / 16) * 1.0 + 0.03;
        const p = f.at(Math.cos(a) * rr, y, Math.sin(a) * rr);
        const slit = new THREE.PlaneGeometry(0.34, 1.3);
        slit.rotateY(Math.PI / 2 - a);
        slit.translate(p.x, p.y, p.z);
        tint(slit, 0x7affb0);
        fel.push(slit);
        if (lv % 2 === 0) glows.push({ x: p.x, y: p.y, z: p.z, size: 1.6, color: 0x5aff90 });
      }
    // a ring of runes cut in the ground round the foot, and cracks running out of it
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const rr = 6.4;
      const lx = t.x + Math.cos(a) * rr;
      const lz = t.z + Math.sin(a) * rr;
      const g = new THREE.PlaneGeometry(0.5, 0.9);
      g.rotateX(-Math.PI / 2);
      g.rotateY(-a);
      g.translate(X + lx, H(lx, lz) + 0.04, lz);
      tint(g, 0x1e9a50);
      fel.push(g);
    }
    for (let c = 0; c < 9; c++) {
      let a = (c / 9) * Math.PI * 2 + r() * 0.5;
      let px = t.x + Math.cos(a) * 5;
      let pz = t.z + Math.sin(a) * 5;
      let wdt = 0.32;
      const steps = 6 + Math.floor(r() * 6);
      for (let k = 0; k < steps; k++) {
        a += (r() - 0.5) * 0.9;
        const len = 1.2 + r() * 1.6;
        const nx = px + Math.cos(a) * len;
        const nz = pz + Math.sin(a) * len;
        const g = new THREE.PlaneGeometry(wdt, len + 0.1);
        g.rotateX(-Math.PI / 2);
        g.rotateY(Math.PI / 2 - a);
        const mx = (px + nx) / 2;
        const mz = (pz + nz) / 2;
        g.translate(X + mx, H(mx, mz) + 0.05, mz);
        tint(g, new THREE.Color(0x14a046).multiplyScalar(1 - (k / steps) * 0.7));
        fel.push(g);
        px = nx;
        pz = nz;
        wdt *= 0.84;
      }
    }
    const top = f.at(0, 17.6, 0);
    glows.push({ x: top.x, y: top.y, z: top.z, size: 9, color: 0x6aff9a });
    glows.push({ x: top.x, y: top.y - 9, z: top.z, size: 4, color: 0x3ac87a });
    col.circle(X + t.x, t.z, 4.3);
  }

  // ------------------------------------------------------------ Brother Caldus's camp: tents, censer, the only warm light
  {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      const tx = CAMP.x + Math.cos(a) * 7;
      const tz = CAMP.z + Math.sin(a) * 6;
      const f = F(tx, tz, -a, H(tx, tz));
      put(ctx, "flat", new THREE.ConeGeometry(2.0, 2.6, 6, 1, true), f, 0, 1.3, 0, 0, 0, 0, 0xc8bca0);
      col.circle(X + tx, tz, 1.9);
    }
    const fireP = F(CAMP.x + 4, CAMP.z - 2);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      put(ctx, "flat", rockGeo(k + 40, false, 0x5a564e), fireP, Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8, 0, 0, 0, 0xffffff);
    }
    fires.push(fireP.at(0, 0.3, 0));
    smoke.push(fireP.at(0, 0.8, 0));
    // the censer post: the shrine
    const sx = -26;
    const sz = -96;
    const f = F(sx, sz, 0);
    put(ctx, "planksDark", boxUV(0.22, 3.2, 0.22), f, 0, 1.6, 0, 0, 0, 0, 0x4a4038);
    put(ctx, "planksDark", boxUV(1.2, 0.16, 0.16), f, 0.4, 3.0, 0, 0, 0, 0, 0x4a4038);
    put(ctx, "metal", new THREE.SphereGeometry(0.28, 8, 6), f, 0.85, 2.4, 0, 0, 0, 0, 0xc8a040, false);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      put(ctx, "flat", new THREE.CylinderGeometry(0.04, 0.05, 0.18, 5), f, Math.cos(a) * 0.6, 0.09, Math.sin(a) * 0.6, 0, 0, 0, 0xe8dcc0, false);
    }
    const c = f.at(0.85, 2.4, 0);
    glows.push({ x: c.x, y: c.y, z: c.z, size: 3.6, color: 0xffd080 });
    lamps.push(c.clone());
    col.circle(X + sx, sz, 0.3);
    anchors.shrine = new V3(X + sx, H(sx, sz), sz + 1.5);
    anchors.caldus = new V3(X + CAMP.x, H(CAMP.x, CAMP.z), CAMP.z);
  }

  // ------------------------------------------------------------ banners of a dead kingdom along the road
  for (let z = -130; z < 120; z += 22) {
    for (const side of [-1, 1]) {
      const x = roadX(z) + side * 6.5;
      const f = F(x, z, 0);
      const lean = (r() - 0.5) * 0.12;
      put(ctx, "planksDark", boxUV(0.16, 4.4, 0.16), f, 0, 2.2, 0, lean, 0, 0, 0x7a6a58);
      put(ctx, "planksDark", boxUV(1.3, 0.12, 0.12), f, 0, 4.0, 0.1, lean, 0, 0, 0x7a6a58);
      // a skull on the post's head, the dead kingdom's last word on the matter
      if (r() < 0.6) put(ctx, "flat", new THREE.SphereGeometry(0.17, 8, 6), f, 0, 4.5, 0, 0, 0, 0, 0xd6ccb4, false);
      // the cloth: torn into tongues at the foot, a burned hole or two, faded from red to rust
      const cloth = new THREE.PlaneGeometry(1.15, 2.1, 4, 6);
      const cp = cloth.getAttribute("position");
      const tongue = [0.0, 0.5, 0.15, 0.6, 0.05];
      for (let i = 0; i < cp.count; i++) {
        const u = Math.round((cp.getX(i) / 1.15 + 0.5) * 4);
        const vy = cp.getY(i);
        if (vy < -1.0) cp.setY(i, vy + tongue[u] * (0.6 + r() * 0.6));
        cp.setZ(i, Math.sin(vy * 2.2 + u) * 0.06);
      }
      tint(cloth, (_x, y) => new THREE.Color(0x6a2226).lerp(new THREE.Color(0x4a3428), Math.min(1, Math.max(0, (1.05 - y) / 2.4))));
      const back = cloth.clone();
      put(ctx, "flat", cloth, f, 0, 2.92, 0.12, 0, 0, 0, 0xffffff, false);
      put(ctx, "flat", back, f, 0, 2.92, 0.12, 0, Math.PI, 0, 0xffffff, false);
      col.circle(X + x, z, 0.2);
    }
  }

  // ------------------------------------------------------------ the bone gate and the Citadel's mesa
  {
    const f = F(GATE.x, GATE.z, 0, H(GATE.x, GATE.z));
    for (const side of [-1, 1]) {
      put(ctx, "stoneDark", boxUV(3, 12, 3), f, side * 6, 6, 0, 0, 0, 0, 0x3e3c44);
      put(ctx, "flat", new THREE.SphereGeometry(1.4, 8, 6), f, side * 6, 13, 0, 0, 0, 0, 0xe0d8c4);
      put(ctx, "stoneDark", boxUV(30, 10, 3), f, side * 22.5, 5, 1, 0, 0, 0, 0x34323a);
      col.box(X + GATE.x + side * 6, GATE.z, 3.2, 3.2);
      col.box(X + GATE.x + side * 22.5, GATE.z + 1, 30, 3);
    }
    put(ctx, "stoneDark", boxUV(15, 2.4, 3), f, 0, 11.2, 0, 0, 0, 0, 0x3e3c44);
    for (let k = -5; k <= 5; k++) put(ctx, "flat", new THREE.CylinderGeometry(0.12, 0.12, 2.2, 5), f, k * 0.9, 9.0, 0.8, 0, 0, Math.PI, 0xe0d8c4);
    put(ctx, "flat", new THREE.PlaneGeometry(9, 10), f, 0, 5, -0.6, 0, 0, 0, 0x060608, false);
    for (const side of [-1, 1]) {
      const g = f.at(side * 6, 13, 1.6);
      glows.push({ x: g.x, y: g.y, z: g.z, size: 5, color: 0x9affd0 });
    }
    // the Citadel on its mesa, black against the ash sky
    const m = F(0, 168, 0, H(0, 160));
    put(ctx, "stoneDark", boxUV(70, 30, 30), m, 0, 15, 0, 0, 0, 0, 0x26242a);
    put(ctx, "stoneDark", boxUV(14, 50, 14), m, 0, 25, -4, 0, 0, 0, 0x2a2830);
    for (const side of [-1, 1]) put(ctx, "stoneDark", boxUV(9, 40, 9), m, side * 26, 20, -2, 0, 0, 0, 0x2a2830);
    // battlements, spires and lit slits, so it reads as a fortress and not a block
    for (let k = -8; k <= 8; k++) put(ctx, "stoneDark", boxUV(2.4, 3, 2.4), m, k * 4.1, 31.5, 13.6, 0, 0, 0, 0x26242a);
    put(ctx, "stoneDark", new THREE.ConeGeometry(9.5, 22, 4), m, 0, 61, -4, 0, Math.PI / 4, 0, 0x1e1c22);
    for (const side of [-1, 1]) {
      put(ctx, "stoneDark", new THREE.ConeGeometry(6.2, 16, 4), m, side * 26, 48, -2, 0, Math.PI / 4, 0, 0x1e1c22);
      put(ctx, "stoneDark", boxUV(5, 26, 5), m, side * 13, 13, 14, 0, 0, 0, 0x2a2830);
      put(ctx, "stoneDark", new THREE.ConeGeometry(3.6, 9, 4), m, side * 13, 30.5, 14, 0, Math.PI / 4, 0, 0x1e1c22);
      for (let k = 0; k < 3; k++) {
        const g = m.at(side * 26, 16 + k * 8, 2.8);
        put(ctx, "flat", new THREE.PlaneGeometry(0.7, 2.6), m, side * 26, 16 + k * 8, 2.56, 0, 0, 0, 0x8affc0, false);
        glows.push({ x: g.x, y: g.y, z: g.z, size: 3, color: 0x6aff9a });
      }
    }
    const w = m.at(0, 44, 3.2);
    glows.push({ x: w.x, y: w.y, z: w.z, size: 10, color: 0x7affb0 });
    anchors.gate = new V3(X + GATE.x, H(GATE.x, GATE.z), GATE.z - 4);
  }
  // the stair down from the Keep at the south edge
  {
    const f = F(0, -156, 0);
    for (const side of [-1, 1]) put(ctx, "stoneDark", boxUV(2.4, 7, 2.4), f, side * 5, 3.5, 0, 0, 0, 0, 0x2e2c32);
    put(ctx, "stoneDark", boxUV(12.4, 1.6, 2.4), f, 0, 7.6, 0, 0, 0, 0, 0x2e2c32);
  }
  for (const c of cacheDefs) anchors["cache_" + c.id] = new V3(X + c.x, H(c.x, c.z), c.z);
  anchors.arrive = new V3(X, H(0, -146), -146);

  batch.build(root);
  const felMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
  {
    const felMesh = tag(new THREE.Mesh(merge(fel), felMat), "fx");
    felMesh.renderOrder = 2;
    root.add(felMesh);
  }
  const nodes = zoneNodes(M, root, col, "waste", groundAt);

  // ------------------------------------------------------------ ash fall around the player, and soul wisps
  const ASH = 900;
  const ashPos = new Float32Array(ASH * 3);
  for (let i = 0; i < ASH; i++) {
    ashPos[i * 3] = (Math.random() - 0.5) * 70;
    ashPos[i * 3 + 1] = Math.random() * 24;
    ashPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute("position", new THREE.BufferAttribute(ashPos, 3));
  const ash = tag(new THREE.Points(ashGeo, new THREE.PointsMaterial({ map: glowTex(), color: 0xe0dcd4, size: 0.3, transparent: true, opacity: 0.7, depthWrite: false })), "fx");
  ash.frustumCulled = false;
  root.add(ash);

  const wispMat = new THREE.MeshBasicMaterial({ color: 0x9affd0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const wispGeo = new THREE.SphereGeometry(0.16, 6, 4);
  const wisps = Array.from({ length: 18 }, (_, i) => {
    const home = i < 6 ? TOWERS[i % 3] : i < 12 ? GATE : { x: VILLAGE.x, z: VILLAGE.z };
    const m = tag(new THREE.Mesh(wispGeo, wispMat), "fx");
    root.add(m);
    return { m, hx: home.x + (Math.random() - 0.5) * 16, hz: home.z + (Math.random() - 0.5) * 16, ph: Math.random() * 10 };
  });

  const regionAt = (x: number, z: number) => {
    const lx = x - X;
    if (Math.hypot(lx - CAMP.x, z - CAMP.z) < 20) return "caldus_camp";
    if (Math.hypot(lx - VILLAGE.x, z - VILLAGE.z) < 28) return "dead_village";
    if (z > GATE.z - 18) return "bone_gate";
    if (TOWERS.some((t) => Math.hypot(lx - t.x, z - t.z) < 26)) return "necro_tower";
    if (Math.abs(z - riverZ(lx)) < 12) return "dead_river";
    if (Math.abs(lx - roadX(z)) < 9) return "ash_road";
    return "waste";
  };
  const regions: Record<string, [string, string]> = {
    caldus_camp: ["The Last Rites Camp", "Candles, tallow and one living priest"],
    dead_village: ["The Village of the Unburied", "Nobody here was ever named"],
    bone_gate: ["The Bone Gate", "The Dead Citadel, on its mesa"],
    necro_tower: ["A Necromancer's Tower", "Green fire. The dead walk out of it."],
    dead_river: ["The Dead River", "Crossed on a causeway of ribs"],
    ash_road: ["The Ash Road", "North to the Citadel"],
    waste: ["The Undead Wasteland", "Ash that is not snow. No birds."],
  };
  const surfaceAt = (x: number, z: number): "wood" | "stone" | "dirt" | "grass" => {
    const lx = x - X;
    if (Math.abs(lx - roadX(z)) < 3.5 || z > GATE.z - 4) return "stone";
    return "dirt";
  };

  let nextChoir = 10;
  const update = (dt: number, t: number) => {
    const me = env.players()[0];
    if (me) ash.position.set(me.x, groundAt(me.x, me.z), me.z);
    for (let i = 0; i < ASH; i++) {
      let y = ashPos[i * 3 + 1] - dt * (0.6 + (i % 7) * 0.08);
      if (y < 0) y += 24;
      ashPos[i * 3 + 1] = y;
      ashPos[i * 3] += Math.sin(t * 0.3 + i) * dt * 0.2;
    }
    ashGeo.attributes.position.needsUpdate = true;
    for (const w of wisps) {
      const x = w.hx + Math.sin(t * 0.3 + w.ph) * 5;
      const z = w.hz + Math.cos(t * 0.23 + w.ph * 1.3) * 5;
      w.m.position.set(X + x, H(x, z) + 1.4 + Math.sin(t * 1.1 + w.ph) * 0.5, z);
    }
    wispMat.opacity = 0.6 + Math.sin(t * 1.7) * 0.25;
    felMat.opacity = 0.7 + Math.sin(t * 0.9) * 0.15 + Math.sin(t * 3.7) * 0.05;
    if (t > nextChoir) {
      nextChoir = t + 18 + Math.random() * 20;
      if (me && me.zone === "waste" && !me.dead) env.audio.bell(0.035, 110 + Math.floor(Math.random() * 3) * 15);
    }
  };

  return {
    root,
    groundAt,
    surfaceAt,
    regionAt,
    regions,
    fires,
    lamps,
    glows,
    smoke,
    nodes,
    anchors,
    npcs: WASTE_NPCS,
    update,
    fog: { color: 0x7d776f, density: 0.015 },
    sky: { zen: 0x4a4650, hor: 0xa08a78, sun: 0xffc9a0, dim: 0.8, mix: 0.82 },
  };
}
