// Shared helpers for build.mjs: read a KayKit glTF/GLB, bake its palette atlas into vertex colours,
// flatten the node tree, and write one untextured, vertex-coloured GLB.
import { NodeIO, Document } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { PNG } from "pngjs";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

const pngCache = new Map();
function decode(bytes) {
  const key = bytes.length + ":" + bytes[bytes.length - 1] + ":" + bytes[100];
  if (!pngCache.has(key)) pngCache.set(key, PNG.sync.read(Buffer.from(bytes)));
  return pngCache.get(key);
}

function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
const apply = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const applyN = (m, x, y, z) => {
  const v = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
};

/** Returns { pos:number[], nor:number[], col:number[], idx:number[] } in the source's own units, world transforms applied. */
export async function flatten(file) {
  const doc = await io.read(file);
  const out = { pos: [], nor: [], col: [], idx: [] };
  const visit = (node, parent) => {
    const w = mul(parent, node.getMatrix());
    const mesh = node.getMesh();
    if (mesh) {
      for (const prim of mesh.listPrimitives()) {
        const P = prim.getAttribute("POSITION");
        const N = prim.getAttribute("NORMAL");
        const U = prim.getAttribute("TEXCOORD_0");
        const mat = prim.getMaterial();
        const tex = mat?.getBaseColorTexture();
        const png = tex ? decode(tex.getImage()) : null;
        const factor = mat?.getBaseColorFactor() ?? [1, 1, 1, 1];
        const base = out.pos.length / 3;
        const n = P.getCount();
        const v = [0, 0, 0];
        for (let i = 0; i < n; i++) {
          P.getElement(i, v);
          out.pos.push(...apply(w, v[0], v[1], v[2]));
          if (N) { N.getElement(i, v); out.nor.push(...applyN(w, v[0], v[1], v[2])); } else out.nor.push(0, 1, 0);
          let rgb = [factor[0], factor[1], factor[2]];
          if (png && U) {
            const uv = [0, 0];
            U.getElement(i, uv);
            const px = Math.min(png.width - 1, Math.max(0, Math.floor((uv[0] - Math.floor(uv[0])) * png.width)));
            const py = Math.min(png.height - 1, Math.max(0, Math.floor((uv[1] - Math.floor(uv[1])) * png.height)));
            const o = (py * png.width + px) * 4;
            // The atlas is sRGB; vertex colours are linear, as three.js expects.
            rgb = [srgbToLinear(png.data[o] / 255) * factor[0], srgbToLinear(png.data[o + 1] / 255) * factor[1], srgbToLinear(png.data[o + 2] / 255) * factor[2]];
          } else {
            // an untextured material colour is already linear in glTF
          }
          out.col.push(...rgb);
        }
        const I = prim.getIndices();
        const cnt = I ? I.getCount() : n;
        for (let i = 0; i < cnt; i++) out.idx.push(base + (I ? I.getScalar(i) : i));
      }
    }
    for (const c of node.listChildren()) visit(c, w);
  };
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const scene of doc.getRoot().listScenes()) for (const n of scene.listChildren()) visit(n, I4);
  return out;
}

export function bounds(g) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < g.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], g.pos[i + k]); hi[k] = Math.max(hi[k], g.pos[i + k]); }
  return { lo, hi, size: hi.map((h, k) => h - lo[k]) };
}

/** Uniform scale, then rotate about Y, then translate. */
export function place(g, { scale = 1, rotY = 0, at = [0, 0, 0] } = {}) {
  const [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale];
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pos = [], nor = [];
  for (let i = 0; i < g.pos.length; i += 3) {
    const x = g.pos[i] * sx, y = g.pos[i + 1] * sy, z = g.pos[i + 2] * sz;
    pos.push(x * c + z * s + at[0], y + at[1], -x * s + z * c + at[2]);
    const nx = g.nor[i], nz = g.nor[i + 2];
    nor.push(nx * c + nz * s, g.nor[i + 1], -nx * s + nz * c);
  }
  return { pos, nor, col: g.col, idx: g.idx };
}

export function merge(list) {
  const out = { pos: [], nor: [], col: [], idx: [] };
  for (const g of list) {
    const base = out.pos.length / 3;
    out.pos.push(...g.pos); out.nor.push(...g.nor); out.col.push(...g.col);
    for (const i of g.idx) out.idx.push(base + i);
  }
  return out;
}

/** Centre on x/z, rest on y = 0. */
export function ground(g) {
  const b = bounds(g);
  return place(g, { at: [-(b.lo[0] + b.hi[0]) / 2, -b.lo[1], -(b.lo[2] + b.hi[2]) / 2] });
}

/** KayKit's palette is bright and saturated; Veyrmarch is dark-medieval. Pull colour toward grey and down a little (linear space). */
export function mute(col, sat = 0.7, gain = 0.82) {
  const out = [];
  for (let i = 0; i < col.length; i += 3) {
    const l = 0.2126 * col[i] + 0.7152 * col[i + 1] + 0.0722 * col[i + 2];
    for (let k = 0; k < 3; k++) out.push((l + (col[i + k] - l) * sat) * gain);
  }
  return out;
}

export async function write(file, g, name) {
  g = { ...g, col: mute(g.col) };
  for (const a of [g.pos, g.nor, g.col]) if (a.some((v) => !Number.isFinite(v))) throw new Error(name + ": non-finite vertex data");
  const doc = new Document();
  const buf = doc.createBuffer();
  const mat = doc.createMaterial(name).setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.88).setMetallicFactor(0);
  const prim = doc.createPrimitive()
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(g.pos)).setBuffer(buf))
    .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(new Float32Array(g.nor)).setBuffer(buf))
    .setAttribute("COLOR_0", doc.createAccessor().setType("VEC3").setArray(new Float32Array(g.col)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint32Array(g.idx)).setBuffer(buf))
    .setMaterial(mat);
  const mesh = doc.createMesh(name).addPrimitive(prim);
  doc.createScene(name).addChild(doc.createNode(name).setMesh(mesh));
  doc.getRoot().getAsset().generator = "veyrmarch item-model build";
  await io.write(file, doc);
}
