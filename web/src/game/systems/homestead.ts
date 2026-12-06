import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BASE_STATIONS, type BaseStation } from "../data/base-stations.ts";
import { EXTRA_PIECES } from "./homestead-pieces.ts";

export const PLOT = { x: 6, z: -53, cells: 10, step: 2, height: 2.4, reach: 7 } as const;
export const BUILD_LIMIT = 240;
export type PieceKind = string;
export type PieceInteraction = { piece: Piece; say: (text: string) => void; openChest: () => void; rest: () => void; warmUp: () => void; openCraft: () => void };
export type PieceDef = {
  name: string;
  cost: readonly (readonly [id: string, n: number])[];
  footprint: "edge" | "floor" | "roof" | "prop";
  geometry?: () => BufferGeometry;
  collision?: readonly (readonly [offsetX: number, offsetZ: number, width: number, depth: number])[];
  /** a storage piece: how many kinds of item it holds (each kind stacks to 99) */
  slots?: number;
  interaction?: { label: string; run: (context: PieceInteraction) => void };
};
export const BUILD: Record<string, PieceDef> = Object.assign(Object.create(null), {
  floor: { name: "Floor", footprint: "floor", cost: [["mat_wood", 2]] },
  wall: { name: "Wall", footprint: "edge", cost: [["mat_wood", 4]], collision: [[0, 0, 2, 0.17]] },
  doorway: { name: "Doorway", footprint: "edge", cost: [["mat_wood", 3], ["mat_stone", 2]], collision: [[-0.79, 0, 0.42, 0.2], [0.79, 0, 0.42, 0.2]] },
  roof: { name: "Flat roof", footprint: "roof", cost: [["mat_wood", 4]] },
  stairs: { name: "Stairs", footprint: "prop", cost: [["mat_wood", 4], ["mat_stone", 2]] },
  fence: { name: "Fence", footprint: "edge", cost: [["mat_wood", 2]], collision: [[0, 0, 2, 0.14]] },
  chest: { name: "Chest", footprint: "prop", cost: [["mat_wood", 4], ["mat_iron", 1]], slots: 16, collision: [[0, 0, 1.1, 0.65]], interaction: { label: "Open storage chest", run: (c: PieceInteraction) => c.openChest() } },
  campfire: { name: "Campfire", footprint: "prop", cost: [["mat_stone", 4], ["mat_wood", 2]], collision: [[0, 0, 0.75, 0.75]], interaction: { label: "Warm up at the campfire", run: (c: PieceInteraction) => c.warmUp() } },
  bed: { name: "Bedroll", footprint: "prop", cost: [["mat_wood", 2], ["mat_fibre", 2]], interaction: { label: "Set home respawn at this bedroll", run: (c: PieceInteraction) => c.rest() } },
  bench: { name: BASE_STATIONS.base_workbench.name, footprint: "prop", cost: BASE_STATIONS.base_workbench.cost, collision: [[0, 0, 1.48, 0.62]], interaction: { label: "Craft at your bench", run: (c: PieceInteraction) => c.openCraft() } },
});

export function registerPiece(kind: PieceKind, def: PieceDef & { geometry: () => BufferGeometry }) {
  if (BUILD[kind]) throw new Error("Duplicate homestead piece: " + kind);
  BUILD[kind] = def;
}

const box = (w: number, h: number, d: number, x: number, y: number, z = 0) => new BoxGeometry(w, h, d).translate(x, y, z);
const geometry: Record<Exclude<BaseStation, "base_workbench">, () => BufferGeometry[]> = {
  base_forge: () => [box(1.35, 0.3, 1.15, 0, 0.15), box(1.15, 0.4, 0.95, 0, 0.49), box(0.58, 0.65, 0.48, 0, 0.92, -0.22)],
  base_anvil: () => [box(0.7, 0.54, 0.56, 0, 0.27), box(0.46, 0.2, 0.38, 0, 0.64), box(1.2, 0.16, 0.49, 0, 0.78)],
  base_alchemy: () => [box(1.34, 0.12, 0.7, 0, 0.78), box(0.17, 0.72, 0.59, -0.52, 0.36), box(0.17, 0.72, 0.59, 0.52, 0.36), new CylinderGeometry(0.18, 0.26, 0.32, 10).translate(0.25, 1, 0)],
  base_furnace: () => [box(1.3, 0.5, 1.1, 0, 0.25), box(1.1, 0.75, 0.95, 0, 0.87), box(0.5, 0.9, 0.5, 0, 1.69, -0.18), box(0.5, 0.34, 0.06, 0, 0.82, 0.5)],
  base_rack: () => [box(0.12, 1.45, 0.58, -0.54, 0.72), box(0.12, 1.45, 0.58, 0.54, 0.72), box(1.2, 0.12, 0.12, 0, 1.36), box(0.8, 0.75, 0.12, 0, 0.92)],
};

/** Part colours for each station, in the order its parts are listed (the homestead material reads vertex colours). */
const palette: Record<keyof typeof geometry, number[]> = {
  base_forge: [0x6f6e60, 0x8f8e7d, 0x4a4a42],
  base_anvil: [0x805033, 0x454d50, 0x5a6266],
  base_alchemy: [0xc89152, 0x805033, 0x805033, 0x6a8a9a],
  base_rack: [0x805033, 0x805033, 0xc89152, 0xb08a5a],
  base_furnace: [0x6f6e60, 0x8f8e7d, 0x5a5950, 0xff8a30],
};
function paint(g: BufferGeometry, color: number) {
  const rgb = new Color(color);
  const buf = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < buf.length; i += 3) rgb.toArray(buf, i);
  g.setAttribute("color", new BufferAttribute(buf, 3));
  return g;
}

for (const id of Object.keys(geometry) as (keyof typeof geometry)[]) {
  const { kind, name, cost } = BASE_STATIONS[id];
  registerPiece(kind, {
    name, cost, footprint: "prop", collision: [[0, 0, 1.35, 0.85]],
    interaction: { label: "Craft at " + name, run: (c) => c.openCraft() },
    geometry: () => {
      const parts = geometry[id]().map((g, i) => paint(g, palette[id][i] ?? 0x8f8e7d));
      const merged = mergeGeometries(parts);
      for (const part of parts) part.dispose();
      return merged;
    },
  });
}

for (const [kind, def] of Object.entries(EXTRA_PIECES)) registerPiece(kind, def);

export const pieceKinds = () => Object.keys(BUILD);
/** How many kinds of item this piece stores, or 0 if it is not storage. */
export const storageSlots = (kind: PieceKind) => BUILD[kind]?.slots ?? 0;
/** Walls a roof can rest on. */
const BEARING = new Set(["wall", "doorway", "stone_wall", "window"]);
export type Piece = { kind: PieceKind; i: number; j: number; turn: number; tier?: number };
export const pieceTier = (p: Piece) => p.tier ?? 1;
export type Stock = { id: string; n: number };
export type Homestead = { pieces: Piece[]; chests: Record<string, Stock[]>; bed: string | null };
export type BuildAction =
  | { type: "place"; piece: Piece }
  | { type: "remove" | "rest" | "upgrade"; key: string }
  | { type: "deposit" | "withdraw"; key: string; id: string };
export const emptyHomestead = (): Homestead => ({ pieces: [], chests: {}, bed: null });
export const edgePiece = (kind: PieceKind) => BUILD[kind]?.footprint === "edge";
export const pointInPlot = (x: number, z: number, margin = 0) =>
  x >= PLOT.x - margin && z >= PLOT.z - margin && x <= PLOT.x + PLOT.cells * PLOT.step + margin && z <= PLOT.z + PLOT.cells * PLOT.step + margin;

export function snapPiece(kind: PieceKind, x: number, z: number, turns: number): Piece {
  const turn = (turns % 4 + 4) % 4;
  const a = (x - PLOT.x) / PLOT.step;
  const b = (z - PLOT.z) / PLOT.step;
  return { kind, turn, i: edgePiece(kind) && turn % 2 ? Math.round(a) : Math.floor(a), j: edgePiece(kind) && !(turn % 2) ? Math.round(b) : Math.floor(b) };
}

export function piecePoint(p: Piece) {
  return {
    x: PLOT.x + (p.i + (edgePiece(p.kind) && p.turn % 2 ? 0 : 0.5)) * PLOT.step,
    z: PLOT.z + (p.j + (edgePiece(p.kind) && !(p.turn % 2) ? 0 : 0.5)) * PLOT.step,
  };
}

export function pieceKey(p: Piece) {
  const slot = edgePiece(p.kind) ? (p.turn % 2 ? "e" : "n") : BUILD[p.kind].footprint;
  return `${slot}:${p.i}:${p.j}`;
}

function inside(p: Piece) {
  return !!BUILD[p.kind] && [p.i, p.j, p.turn].every(Number.isInteger) && p.turn >= 0 && p.turn < 4 && p.i >= 0 && p.j >= 0 &&
    p.i < PLOT.cells + (edgePiece(p.kind) && p.turn % 2 ? 1 : 0) &&
    p.j < PLOT.cells + (edgePiece(p.kind) && !(p.turn % 2) ? 1 : 0);
}

export function piecesNear(plot: Homestead, kind: PieceKind | null, origin: { x: number; z: number }, radius: number) {
  return plot.pieces.filter((p) => {
    if (kind !== null && p.kind !== kind) return false;
    const at = piecePoint(p);
    return Math.hypot(at.x - origin.x, at.z - origin.z) <= radius;
  });
}

export function homesteadBed(plot: Homestead) {
  return plot.pieces.find((p) => p.kind === "bed" && pieceKey(p) === plot.bed);
}

function supports(wall: Piece, roof: Piece) {
  if (!BEARING.has(wall.kind)) return false;
  return wall.turn % 2
    ? wall.j === roof.j && (wall.i === roof.i || wall.i === roof.i + 1)
    : wall.i === roof.i && (wall.j === roof.j || wall.j === roof.j + 1);
}

export function price(kind: PieceKind, salvage = false): Stock[] {
  return BUILD[kind].cost.map(([id, n]) => ({ id, n: salvage ? Math.floor(n / 2) : n })).filter(({ n }) => n > 0);
}

export function placementIssue(plot: Homestead, p: Piece, count?: (id: string) => number) {
  if (!inside(p)) return "Aim inside the plot.";
  if (plot.pieces.length >= BUILD_LIMIT) return "The plot is full.";
  const key = pieceKey(p);
  if (plot.pieces.some((q) => pieceKey(q) === key)) return "That snap point is occupied.";
  if (p.kind === "roof" && !plot.pieces.some((q) => supports(q, p))) return "A roof needs a wall, window or doorway along one edge.";
  if (count && price(p.kind).some(({ id, n }) => count(id) < n)) return "Not enough materials.";
  return null;
}

export function removalIssue(plot: Homestead, p: Piece) {
  if (plot.chests[pieceKey(p)]?.length) return "Empty the chest before removing it.";
  if (plot.pieces.some((q) => q.kind === "roof" && supports(p, q) && !plot.pieces.some((wall) => wall !== p && supports(wall, q))))
    return "Remove the supported roof first.";
  return null;
}

export function readHomestead(value: unknown): Homestead {
  const out = emptyHomestead();
  if (!value || typeof value !== "object") return out;
  const raw = value as Partial<Homestead>;
  const keys = new Set<string>();
  if (Array.isArray(raw.pieces)) for (const p of raw.pieces) {
    if (!p || !inside(p) || keys.has(pieceKey(p))) continue;
    keys.add(pieceKey(p));
    out.pieces.push({ kind: p.kind, i: p.i, j: p.j, turn: p.turn, ...(Number.isSafeInteger(p.tier) && p.tier! > 0 ? { tier: p.tier } : {}) });
    if (out.pieces.length === BUILD_LIMIT) break;
  }
  for (const p of out.pieces) {
    const key = pieceKey(p);
    if (p.kind === "bed" && raw.bed === key) out.bed = key;
    const stock = raw.chests?.[key];
    if (storageSlots(p.kind) && Array.isArray(stock)) out.chests[key] = stock.filter((s) => s && typeof s.id === "string" && Number.isSafeInteger(s.n) && s.n > 0);
  }
  return out;
}
