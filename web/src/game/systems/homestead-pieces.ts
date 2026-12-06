/**
 * More homestead pieces: stone building, windows, lights, furniture and storage.
 * Procedural boxes and cylinders only, merged into one coloured geometry per kind, so every
 * kind costs one instanced draw call however many are placed.
 */
import { BoxGeometry, BufferAttribute, type BufferGeometry, Color, CylinderGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PieceDef } from "./homestead.ts";

type Box = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) => void;
type Cyl = (x: number, y: number, z: number, top: number, base: number, h: number, color: number, sides?: number) => void;

function shape(draw: (box: Box, cyl: Cyl) => void): () => BufferGeometry {
  return () => {
    const parts: BufferGeometry[] = [];
    const add = (g: BufferGeometry, color: number, x: number, y: number, z: number) => {
      const rgb = new Color(color);
      const buf = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < buf.length; i += 3) rgb.toArray(buf, i);
      g.setAttribute("color", new BufferAttribute(buf, 3));
      parts.push(g.translate(x, y, z));
    };
    draw((x, y, z, w, h, d, c) => add(new BoxGeometry(w, h, d), c, x, y, z),
      (x, y, z, top, base, h, c, sides = 8) => add(new CylinderGeometry(top, base, h, sides), c, x, y, z));
    const merged = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    return merged;
  };
}

const timber = 0x805033, oak = 0xc89152, iron = 0x454d50, stone = 0x8f8e7d, stoneDark = 0x6f6e60, cloth = 0x8a2f2a, flame = 0xffb340, gold = 0xd9a93a;

/** A stored item kind holds up to 99; `slots` is how many kinds a box holds. */
export const EXTRA_PIECES: Record<string, PieceDef & { geometry: () => BufferGeometry }> = {
  stone_wall: {
    name: "Stone wall", footprint: "edge", cost: [["mat_stone", 6]], collision: [[0, 0, 2, 0.3]],
    geometry: shape((box) => {
      for (let row = 0; row < 6; row++) {
        const y = 0.2 + row * 0.4, shift = row % 2 ? 0.25 : 0;
        for (let i = 0; i < 4; i++) box(-0.75 + i * 0.5 + shift - (i === 3 && shift ? 0.25 : 0), y, 0, i === 3 && shift ? 0.23 : 0.48, 0.38, 0.32, (row + i) % 3 ? stone : stoneDark);
      }
    }),
  },
  window: {
    name: "Shuttered window", footprint: "edge", cost: [["mat_wood", 5], ["mat_stone", 1]], collision: [[0, 0, 2, 0.17]],
    geometry: shape((box) => {
      for (const x of [-0.9, 0.9]) box(x, 1.2, 0, 0.17, 2.4, 0.24, timber);
      box(0, 2.31, 0, 2, 0.18, 0.25, timber);
      for (let i = 0; i < 3; i++) box(0, 0.28 + i * 0.3, 0, 1.7, 0.28, 0.12, i % 2 ? 0xb8844e : oak);
      for (let i = 0; i < 2; i++) box(0, 1.95 + i * 0.3, 0, 1.7, 0.28, 0.12, i % 2 ? 0xb8844e : oak);
      box(0, 1.38, 0, 1.7, 0.08, 0.14, timber);
      box(0, 1.85, 0, 1.7, 0.08, 0.14, timber);
      for (const x of [-0.6, 0.6]) box(x, 1.6, 0.14, 0.5, 0.55, 0.05, 0x6a8a5a);
    }),
  },
  stone_floor: {
    name: "Flagstone floor", footprint: "floor", cost: [["mat_stone", 3]],
    geometry: shape((box) => {
      box(0, -0.01, 0, 1.98, 0.17, 1.98, stoneDark);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(-0.49 + i * 0.98, 0.1, -0.49 + j * 0.98, 0.94, 0.06, 0.94, (i + j) % 2 ? stone : 0x9c9a88);
    }),
  },
  torch: {
    name: "Standing torch", footprint: "prop", cost: [["mat_wood", 1], ["mat_coal", 1]], collision: [[0, 0, 0.25, 0.25]],
    geometry: shape((box, cyl) => {
      cyl(0, 0.75, 0, 0.05, 0.07, 1.5, timber, 6);
      cyl(0, 1.55, 0, 0.11, 0.08, 0.16, iron, 6);
      cyl(0, 1.75, 0, 0, 0.11, 0.3, flame, 5);
      box(0, 0.03, 0, 0.36, 0.06, 0.36, stone);
    }),
  },
  lantern_post: {
    name: "Lantern post", footprint: "prop", cost: [["mat_wood", 2], ["mat_iron", 1], ["mat_coal", 1]], collision: [[0, 0, 0.3, 0.3]],
    geometry: shape((box) => {
      box(0, 1.1, 0, 0.16, 2.2, 0.16, timber);
      box(0.3, 2.12, 0, 0.6, 0.08, 0.08, timber);
      box(0.52, 1.86, 0, 0.26, 0.34, 0.26, iron);
      box(0.52, 1.86, 0, 0.2, 0.26, 0.28, flame);
      box(0, 0.05, 0, 0.5, 0.1, 0.5, stone);
    }),
  },
  table: {
    name: "Table", footprint: "prop", cost: [["mat_wood", 4]], collision: [[0, 0, 1.4, 0.8]],
    geometry: shape((box) => {
      box(0, 0.8, 0, 1.5, 0.09, 0.85, oak);
      for (const x of [-0.65, 0.65]) for (const z of [-0.33, 0.33]) box(x, 0.38, z, 0.1, 0.76, 0.1, timber);
    }),
  },
  stool: {
    name: "Stool", footprint: "prop", cost: [["mat_wood", 2]], collision: [[0, 0, 0.45, 0.45]],
    geometry: shape((box, cyl) => {
      cyl(0, 0.48, 0, 0.24, 0.24, 0.07, oak, 10);
      for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) box(x, 0.22, z, 0.06, 0.44, 0.06, timber);
    }),
  },
  shelf: {
    name: "Shelf", footprint: "prop", cost: [["mat_wood", 3]], collision: [[0, 0, 1.3, 0.4]],
    geometry: shape((box) => {
      for (const x of [-0.6, 0.6]) box(x, 0.85, 0, 0.08, 1.7, 0.38, timber);
      for (let i = 0; i < 4; i++) box(0, 0.12 + i * 0.5, 0, 1.2, 0.06, 0.36, oak);
      for (let i = 0; i < 4; i++) box(-0.4 + i * 0.22, 0.73, 0, 0.12, 0.38, 0.22, [0x6a4a8a, 0x8a3a2a, 0x3a6a4a, 0xb08a3a][i]);
    }),
  },
  banner: {
    name: "Banner", footprint: "prop", cost: [["mat_wood", 2], ["mat_fibre", 3]], collision: [[0, 0, 0.3, 0.3]],
    geometry: shape((box, cyl) => {
      cyl(0, 1.3, 0, 0.04, 0.05, 2.6, timber, 6);
      box(0.4, 2.5, 0, 0.9, 0.05, 0.05, timber);
      box(0.4, 1.9, 0, 0.8, 1.15, 0.03, cloth);
      box(0.4, 1.95, 0.02, 0.3, 0.3, 0.02, gold);
      box(0, 0.04, 0, 0.4, 0.08, 0.4, stone);
    }),
  },
  weapon_rack: {
    name: "Weapon rack", footprint: "prop", cost: [["mat_wood", 4], ["mat_iron", 1]], collision: [[0, 0, 1.3, 0.45]],
    geometry: shape((box) => {
      for (const x of [-0.6, 0.6]) box(x, 0.7, 0, 0.1, 1.4, 0.4, timber);
      box(0, 1.3, -0.1, 1.3, 0.08, 0.1, oak);
      box(0, 0.25, 0.08, 1.3, 0.08, 0.2, oak);
      for (let i = 0; i < 4; i++) box(-0.42 + i * 0.28, 0.9, 0, 0.05, 1.1, 0.05, i % 2 ? 0xa9aeb4 : 0x8a7a68);
    }),
  },
  crate: {
    name: "Storage crate", footprint: "prop", cost: [["mat_wood", 3]], slots: 8, collision: [[0, 0, 0.8, 0.8]],
    interaction: { label: "Open storage crate", run: (c) => c.openChest() },
    geometry: shape((box) => {
      box(0, 0.36, 0, 0.78, 0.7, 0.78, oak);
      for (const y of [0.05, 0.68]) box(0, y, 0, 0.82, 0.08, 0.82, timber);
      box(0, 0.36, 0.4, 0.08, 0.7, 0.02, timber);
    }),
  },
  strongbox: {
    name: "Iron strongbox", footprint: "prop", cost: [["mat_iron", 4], ["mat_wood", 2], ["mat_coal", 1]], slots: 32, collision: [[0, 0, 1.3, 0.75]],
    interaction: { label: "Open iron strongbox", run: (c) => c.openChest() },
    geometry: shape((box) => {
      box(0, 0.38, 0, 1.3, 0.64, 0.76, 0x5a5e62);
      box(0, 0.76, 0, 1.36, 0.16, 0.8, iron);
      for (const x of [-0.5, 0, 0.5]) box(x, 0.45, 0, 0.1, 0.8, 0.8, 0x2e3236);
      box(0, 0.58, 0.41, 0.2, 0.22, 0.04, gold);
    }),
  },
};
