import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { flatten } from "../engine/kit";
import { PLAY_ITEMS as ITEMS } from "../data/items.ts";

const heldMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x444444 });

/** Held-item models. Built along +y from the grip; the hand socket turns +y forward. */

const phong = (color: number, shininess = 40) => new THREE.MeshPhongMaterial({ color, shininess, specular: 0x444444 });
const lam = (color: number) => new THREE.MeshLambertMaterial({ color });

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  return o;
}

function blade(len: number, w: number, color: number, shininess = 70) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2.4, len * 0.85);
  s.lineTo(0, len);
  s.lineTo(-w / 2.4, len * 0.85);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1 });
  g.translate(0, 0, -0.01);
  return mesh(g, phong(color, shininess));
}

/**
 * Held models. Each family/item maps to an authored CC0 glTF (public/models/shared_held_*.glb, built by
 * scripts/build-held-glbs.py); the code-built model below shows until the file arrives and stays for the few items
 * that have no authored counterpart (Cookie's and Smacko's own looks, the lantern, the musket).
 */
export function weaponModel(id: string): THREE.Group {
  const out = new THREE.Group();
  const raw = buildWeapon(id);
  let fallback: THREE.Object3D | null = null;
  if (raw.children.length) {
    fallback = flatten(raw, heldMat);
    fallback.castShadow = true;
    out.add(fallback);
  }
  const held = heldAsset(id);
  if (held) {
    heldTemplate(held.url).then((tpl) => {
      if (!tpl) return;
      if (fallback) out.remove(fallback);
      const model = wrapHeld(tpl, held);
      out.add(model);
      if (id === "wpn_ember_sword") out.add(mesh(new THREE.BoxGeometry(0.02, 0.6, 0.012), new THREE.MeshBasicMaterial({ color: 0xff8a30 }), 0, 0.5, 0.012));
    });
  }
  return out;
}

type Held = {
  url: string;
  /** metres from the butt of the model to the palm */
  hand: number;
  /** metres from the palm to the far end (blade tip, spear point, head); a shield's full height instead */
  tip: number;
  /** colour of the model's "metal" material; the rest keeps the colours it was authored with */
  metal: number;
  /** extra scale on top of tip/hand (the big club is the club, larger) */
  scale?: number;
};

const M = "/models/shared_held_";
const COPPER = 0xc07a42, BRONZE = 0xb8803a, SILVER = 0xdde0ea, BLACK = 0x2a2c30, RUBY = 0xc23a52;
/** Sword models by item; every other sword takes the arming sword. */
const SWORD_BY_ID: Record<string, [string, number | null]> = {
  wpn_copper_sword: ["sword_b", COPPER],
  wpn_home_bronze_sword: ["sword_b", BRONZE],
  wpn_iron_sword: ["sword_a", null],
  wpn_steel_sword: ["sword_c", null],
  wpn_home_forged_blade: ["sword_i", null],
  wpn_home_silver_sword: ["sword_d", SILVER],
  wpn_blackiron_sword: ["sword_e", BLACK],
  wpn_graveiron_sword: ["sword_f", null],
  wpn_ember_sword: ["sword_g", 0xd8a070],
  wpn_home_ruby_blade: ["sword_h", RUBY],
};

function heldAsset(id: string): Held | null {
  if (id === "wpn_cookie_blade" || id === "wpn_cookie_pick" || id === "wpn_smacko" || id === "lantern" || id === "musket") return null;
  const d = ITEMS[id];
  const metal = d ? metalOf(id, d.tier) : 0xc8ccd2;
  const f = (name: string, hand: number, tip: number, tint = metal): Held => ({ url: `${M}${name}.glb`, hand, tip, metal: tint });
  if (id === "club") return f("club_a", 0.12, 0.7);
  if (id === "bigclub") return f("club_a", 0.15, 1.15);
  if (id === "hammer") return f("hammer_a", 0.12, 0.46, 0xc8ccd2);
  if (id === "spear") return f("spear_a", 0.5, 1.6, 0x9aa0a6);
  if (id === "shield") return f("ironbound_a", 0.32, 0.64, 0x8a8f96);
  if (d?.moveset === "shield") {
    switch (id) {
      case "arm_home_buckler": return f("buckler_a", 0.2, 0.4, 0x8a8f96);
      case "arm_home_band_shield": return f("ironbound_a", 0.32, 0.64, 0x9aa0a6);
      case "arm_home_bronze_shield": return f("roundshield_a", 0.32, 0.64, BRONZE);
      case "arm_iron_shield": return f("heater_a", 0.4, 0.8, 0x9aa0a6);
      case "arm_home_silver_shield": return f("kite_a", 0.42, 0.85, SILVER);
      case "arm_gi_shield": return f("kite_a", 0.42, 0.85, 0x34363a);
      default: return f("kite_a", 0.42, 0.85, 0xc8ccd2);
    }
  }
  if (!d) return null;
  switch (d.family) {
    case "sword": {
      const [name, tint] = SWORD_BY_ID[id] ?? ["sword_a", null];
      return f(name, 0.12, 0.92, tint ?? metal);
    }
    case "greatsword": return f(id === "wpn_grave_blade" || id === "wpn_finlay_longsword" ? "greatsword_b" : "greatsword_a", 0.2, 1.25);
    case "dagger": return f(id === "wpn_stone_knife" ? "dagger_c" : id === "wpn_graveiron_dagger" ? "dagger_b" : "dagger_a", 0.07, id === "wpn_stone_knife" ? 0.3 : 0.38, id === "wpn_stone_knife" ? 0x3a3835 : metal);
    case "axe": return id === "wpn_iron_axe" ? f("axe_a", 0.16, 0.66) : f(id === "wpn_home_forged_axe" ? "waraxe_b" : "waraxe_a", 0.2, 0.85);
    case "mace": return f(id === "wpn_home_bronze_mace" ? "mace_b" : "mace_a", 0.15, 0.6, id === "wpn_home_bronze_mace" ? BRONZE : metal);
    case "spear": {
      const name = id === "wpn_steel_spear" ? "spear_b" : id === "wpn_home_silver_spear" ? "spear_c" : id === "wpn_home_tongspear" ? "spear_d" : "spear_a";
      return f(name, 0.5, 1.6, id === "wpn_home_silver_spear" ? SILVER : metal);
    }
    case "pick": return f("pick_a", 0.12, 0.68, id === "wpn_stone_pick" ? 0x6a6660 : metal);
    default: return null;
  }
}

const loader = new GLTFLoader();
const templates = new Map<string, Promise<THREE.Object3D | null>>();
/** Held files are tiny and never evicted: geometry is shared by every clone, so it is tagged shared and never disposed with a holder. */
function heldTemplate(url: string) {
  let p = templates.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((g) => {
      g.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) { m.geometry.userData.owner = "shared"; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; }
      });
      return g.scene;
    }, () => null);
    templates.set(url, p);
  }
  return p;
}

const metalMats = new Map<string, THREE.Material>();
function metalMaterial(base: THREE.Material, url: string, color: number) {
  const key = `${url}:${color}`;
  let m = metalMats.get(key);
  if (!m) {
    m = base.clone();
    (m as THREE.MeshStandardMaterial).color.set(color).multiplyScalar(1.35);
    m.userData.owner = "shared";
    metalMats.set(key, m);
  }
  return m;
}

function wrapHeld(tpl: THREE.Object3D, h: Held) {
  const model = tpl.clone(true);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && (m.material as THREE.Material).name === "metal") m.material = metalMaterial(m.material as THREE.Material, h.url, h.metal);
  });
  const box = new THREE.Box3().setFromObject(model);
  const height = box.max.y - box.min.y || 1;
  const shield = h.url.includes("shield");
  const k = (shield ? h.tip : h.tip + h.hand) / height * (h.scale ?? 1);
  model.scale.setScalar(k);
  model.position.y = shield ? -height * k / 2 : -h.hand * (h.scale ?? 1);
  const wrap = new THREE.Group();
  wrap.add(model);
  return wrap;
}

function buildWeapon(id: string): THREE.Group {
  const g = new THREE.Group();
  const grip = lam(0x3c2a1c);
  switch (id) {
    case "wpn_stone_knife": {
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 6), lam(0x7a5e40), 0, 0.02, 0));
      g.add(mesh(new THREE.TorusGeometry(0.03, 0.01, 4, 8), lam(0xb59a55), 0, 0.08, 0, Math.PI / 2));
      const b = blade(0.22, 0.06, 0x2e2d2b, 20);
      b.position.y = 0.1;
      g.add(b);
      break;
    }
    case "wpn_copper_sword":
    case "wpn_iron_sword": {
      const steel = id === "wpn_iron_sword" ? 0x9aa0a6 : 0xc07a42;
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.2, 6), grip, 0, 0.02, 0));
      g.add(mesh(new THREE.SphereGeometry(0.04, 6, 5), phong(0x8a6a40), 0, -0.1, 0));
      g.add(mesh(new THREE.BoxGeometry(0.24, 0.03, 0.05), phong(id === "wpn_iron_sword" ? 0x55595e : 0x8a5a30), 0, 0.13, 0));
      const b = blade(id === "wpn_iron_sword" ? 0.85 : 0.75, 0.07, steel, 90);
      b.position.y = 0.14;
      g.add(b);
      break;
    }
    case "wpn_cookie_blade": {
      g.add(mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.22, 8), lam(0x8e2f2f), 0, 0.02, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), lam(0x1c1916), 0, -0.11, 0, 0, 0, 0));
      g.add(mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), phong(0xb5893a, 80), 0, 0.15, 0, 0, Math.PI / 2, 0));
      const b = blade(0.82, 0.1, 0x8e2f2f, 10);
      b.position.y = 0.16;
      g.add(b);
      const edge = blade(0.84, 0.05, 0xd4a64a, 100);
      edge.position.set(0, 0.15, 0.012);
      g.add(edge);
      break;
    }
    case "wpn_stone_pick":
    case "wpn_copper_pick":
    case "wpn_cookie_pick": {
      const haft = id === "wpn_cookie_pick" ? lam(0x8e2f2f) : lam(0x7a5e40);
      const head = id === "wpn_cookie_pick" ? phong(0xb5893a, 90) : id === "wpn_copper_pick" ? phong(0xc07a42, 60) : lam(0x6a6660);
      g.add(mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.75, 6), haft, 0, 0.28, 0));
      const pick = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.42, 5), head);
      pick.rotation.z = Math.PI / 2;
      pick.position.set(0.18, 0.62, 0);
      pick.castShadow = true;
      g.add(pick);
      g.add(mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), head, -0.04, 0.62, 0));
      break;
    }
    case "wpn_smacko": {
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.18, 6), grip, 0, 0.02, 0));
      g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), phong(0xb5893a, 90), 0, 0.13, 0));
      const b = blade(0.7, 0.06, 0xb0b4b8, 90);
      b.position.y = 0.15;
      g.add(b);
      break;
    }
    case "shield": {
      const s = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 14), lam(0x7a5e40), 0, 0, 0, Math.PI / 2, 0, 0);
      g.add(s);
      g.add(mesh(new THREE.TorusGeometry(0.31, 0.03, 5, 16), lam(0x4a3a2a), 0, 0, 0, 0, 0, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), phong(0x55595e), 0, 0, 0.05, Math.PI / 2, 0, 0));
      break;
    }
    case "club": {
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.025, 0.7, 6), lam(0xd8ccb4), 0, 0.3, 0));
      g.add(mesh(new THREE.SphereGeometry(0.08, 6, 5), lam(0xd8ccb4), 0, 0.66, 0));
      break;
    }
    case "bigclub": {
      g.add(mesh(new THREE.CylinderGeometry(0.11, 0.04, 1.2, 7), lam(0x5b4632), 0, 0.5, 0));
      for (let i = 0; i < 4; i++) g.add(mesh(new THREE.ConeGeometry(0.03, 0.12, 4), lam(0x55595e), Math.cos(i * 1.6) * 0.1, 0.9, Math.sin(i * 1.6) * 0.1, 0, 0, Math.cos(i * 1.6) * -1.5));
      break;
    }
    case "spear": {
      g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 5), lam(0x6a5440), 0, 0.4, 0));
      g.add(mesh(new THREE.ConeGeometry(0.04, 0.22, 4), lam(0x2e2d2b), 0, 1.3, 0));
      break;
    }
    case "musket": {
      g.add(mesh(new THREE.BoxGeometry(0.06, 0.9, 0.08), lam(0x5b4632), 0, 0.2, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), phong(0x55595e), 0, 0.85, 0.02));
      g.add(mesh(new THREE.ConeGeometry(0.02, 0.3, 4), phong(0xd0d4d8, 90), 0, 1.25, 0.02));
      break;
    }
    case "lantern": {
      g.add(mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), new THREE.MeshBasicMaterial({ color: 0xffc070 }), 0, -0.15, 0));
      break;
    }
    case "hammer": {
      g.add(mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.4, 6), lam(0x7a5e40), 0, 0.15, 0));
      g.add(mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), phong(0x55595e), 0, 0.34, 0));
      break;
    }
    case "bow": {
      // A longbow held at the riser: limbs arc out from it to the nocks at ±0.5 m, the string runs straight between the nocks.
      // No game item uses it yet; a GLB, when one arrives, goes in heldAsset (the code model is the fallback).
      const limb = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.12, -0.5, 0), new THREE.Vector3(-0.03, -0.3, 0), new THREE.Vector3(0.02, -0.1, 0), new THREE.Vector3(0.02, 0, 0),
        new THREE.Vector3(0.02, 0.1, 0), new THREE.Vector3(-0.03, 0.3, 0), new THREE.Vector3(-0.12, 0.5, 0),
      ]);
      g.add(mesh(new THREE.TubeGeometry(limb, 20, 0.012, 6, false), lam(0x7a5e40)));
      g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 4), lam(0xd8ccb4), -0.12, 0, 0));
      g.add(mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), lam(0x5b4632), 0, 0, 0));
      break;
    }
    default:
      familyModel(g, id, grip);
  }
  return g;
}

/** Metal by tier: iron grey, steel bright, black iron near-black; a few items have their own. */
function metalOf(id: string, tier: number) {
  if (id === "wpn_ember_sword") return 0xd8a070;
  if (id === "wpn_finlay_longsword" || id === "wpn_blackiron_sword") return 0x2a2c30;
  if (id === "wpn_fangbreaker") return 0xe8e0cc;
  return tier >= 6 ? 0x34363a : tier >= 5 ? 0xc8ccd2 : tier >= 4 ? 0x9aa0a6 : 0xc07a42;
}

/** Weapons and shields without a hand-made model: built from their family and tier. */
function familyModel(g: THREE.Group, id: string, grip: THREE.Material) {
  const d = ITEMS[id];
  if (!d) return;
  const metal = metalOf(id, d.tier);
  switch (d.family) {
    case "sword":
    case "greatsword": {
      const big = d.family === "greatsword";
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.024, big ? 0.34 : 0.2, 6), grip, 0, big ? -0.04 : 0.02, 0));
      g.add(mesh(new THREE.SphereGeometry(big ? 0.05 : 0.04, 6, 5), phong(0x8a6a40), 0, big ? -0.22 : -0.1, 0));
      g.add(mesh(new THREE.BoxGeometry(big ? 0.34 : 0.24, 0.035, 0.05), phong(d.tier >= 6 ? 0x1c1c20 : 0x55595e), 0, 0.13, 0));
      const b = blade(big ? 1.15 : 0.88, big ? 0.095 : 0.07, metal, 100);
      b.position.y = 0.14;
      g.add(b);
      if (id === "wpn_ember_sword") g.add(mesh(new THREE.BoxGeometry(0.02, 0.6, 0.012), new THREE.MeshBasicMaterial({ color: 0xff8a30 }), 0, 0.5, 0.012));
      break;
    }
    case "dagger": {
      g.add(mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.14, 6), grip, 0, 0.02, 0));
      g.add(mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), phong(0x55595e), 0, 0.1, 0));
      const b = blade(0.32, 0.055, metal, 100);
      b.position.y = 0.11;
      g.add(b);
      break;
    }
    case "axe": {
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.78, 6), lam(0x6a4e34), 0, 0.28, 0));
      const head = mesh(new THREE.BoxGeometry(0.03, 0.2, 0.22), phong(metal, 80), 0, 0.6, 0.1);
      g.add(head);
      g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10, 1, false, 0, Math.PI), phong(metal, 90), 0, 0.6, 0.2, 0, 0, Math.PI / 2));
      break;
    }
    case "mace": {
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.6, 6), grip, 0, 0.2, 0));
      g.add(mesh(new THREE.SphereGeometry(0.075, 8, 6), phong(metal, 80), 0, 0.53, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(mesh(new THREE.BoxGeometry(0.02, 0.14, 0.06), phong(metal, 80), Math.cos(a) * 0.07, 0.53, Math.sin(a) * 0.07, 0, -a, 0));
      }
      break;
    }
    case "spear": {
      g.add(mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.7, 6), lam(0x7a5e40), 0, 0.5, 0));
      g.add(mesh(new THREE.ConeGeometry(0.05, 0.28, 4), phong(metal, 90), 0, 1.48, 0));
      break;
    }
    case "pick": {
      g.add(mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.62, 6), lam(0x6a4e34), 0, 0.22, 0));
      const head = mesh(new THREE.CylinderGeometry(0.025, 0.012, 0.46, 5), phong(metal, 80), 0, 0.5, 0, 0, 0, Math.PI / 2);
      g.add(head);
      break;
    }
    case "shield": {
      if (id === "arm_steel_kite") {
        const s = mesh(new THREE.CylinderGeometry(0.3, 0.12, 0.8, 4, 1), phong(0x9aa0a6, 70), 0, 0, 0, Math.PI / 2, Math.PI / 4, 0);
        s.scale.set(1, 1, 0.18);
        g.add(s);
      } else {
        g.add(mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.07, 6), phong(0x6a6e74, 60), 0, 0, 0, Math.PI / 2, 0, 0));
        g.add(mesh(new THREE.TorusGeometry(0.33, 0.025, 5, 6), phong(0x3a3c40), 0, 0, 0));
      }
      g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8), phong(0x55595e), 0, 0, 0.05, Math.PI / 2, 0, 0));
      break;
    }
  }
}
