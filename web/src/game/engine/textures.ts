import * as THREE from "three";
import { rng, type Rand } from "./noise";

/**
 * Every texture is painted on a canvas at load. No downloads, no licences, and each one
 * stays inside the art bible's palette: bone stone, soot timber, moss, copper, wool, and
 * one nursery red that belongs to Cookie.
 */

type Paint = (g: CanvasRenderingContext2D, w: number, h: number, r: Rand) => void;

const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, w: number, h: number, paint: Paint, opts: { repeat?: boolean; color?: boolean; mips?: boolean } = {}) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  paint(g, w, h, rng(key.length * 7919 + key.charCodeAt(0) * 31));
  const t = new THREE.CanvasTexture(c);
  if (opts.color !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (opts.mips === false) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  cache.set(key, t);
  return t;
}

const rgb = (r: number, g: number, b: number, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/**
 * Draw something at (x, y) and again on the far side of every edge it reaches, so a
 * repeating texture never shows a seam. `pad` is how far the shape reaches from (x, y).
 */
function wrapDraw(w: number, h: number, x: number, y: number, pad: number, draw: (x: number, y: number) => void) {
  for (const dx of [0, -w, w])
    for (const dy of [0, -h, h]) {
      const px = x + dx, py = y + dy;
      if (px > -pad && px < w + pad && py > -pad && py < h + pad) draw(px, py);
    }
}

function speckle(g: CanvasRenderingContext2D, w: number, h: number, r: Rand, n: number, lo: number, hi: number, size: number, alpha = 1) {
  for (let i = 0; i < n; i++) {
    const v = lo + (hi - lo) * r();
    g.fillStyle = rgb(v, v, v, alpha);
    const s = size * (0.5 + r());
    const sh = s * (0.6 + r() * 0.8);
    wrapDraw(w, h, r() * w, r() * h, s + 1, (x, y) => g.fillRect(x, y, s, sh));
  }
}

/** Soft, wrapped colour blotches: the wash a painter lays down before the detail. */
function wash(g: CanvasRenderingContext2D, w: number, h: number, r: Rand, n: number, color: (r: Rand) => string, rx: [number, number], ry: [number, number]) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = color(r);
    const a = rx[0] + r() * (rx[1] - rx[0]);
    const b = ry[0] + r() * (ry[1] - ry[0]);
    const rot = r() * Math.PI;
    wrapDraw(w, h, r() * w, r() * h, Math.max(a, b), (x, y) => {
      g.beginPath();
      g.ellipse(x, y, a, b, rot, 0, Math.PI * 2);
      g.fill();
    });
  }
}

/** Near-white grain multiplied over terrain vertex colour. */
export const detailTex = () =>
  make("detail", 512, 512, (g, w, h, r) => {
    g.fillStyle = rgb(228, 228, 226);
    g.fillRect(0, 0, w, h);
    // broad soft washes, like a brush dragged through wet paint
    wash(g, w, h, r, 80, (r) => {
      const v = r() < 0.5 ? 150 : 255;
      return rgb(v, v, v - 8, 0.05);
    }, [30, 120], [12, 52]);
    speckle(g, w, h, r, 9000, 196, 250, 1.6, 0.4);
    // scattered grit and small stones, each with a lit edge and a soft contact shadow
    for (let i = 0; i < 120; i++) {
      const s = 1.5 + r() * 3.8, rot = r() * Math.PI;
      wrapDraw(w, h, r() * w, r() * h, s * 2, (x, y) => {
        g.fillStyle = rgb(110, 106, 98, 0.28);
        g.beginPath();
        g.ellipse(x + s * 0.3, y + s * 0.35, s * 1.1, s * 0.8, rot, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = rgb(158, 152, 142, 0.55);
        g.beginPath();
        g.ellipse(x, y, s, s * 0.7, rot, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = rgb(250, 248, 240, 0.45);
        g.beginPath();
        g.ellipse(x - s * 0.25, y - s * 0.3, s * 0.5, s * 0.3, 0, 0, Math.PI * 2);
        g.fill();
      });
    }
    // fine blades and twigs
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = rgb(170 + r() * 50, 180 + r() * 50, 150 + r() * 40, 0.3);
      g.lineWidth = 1;
      const dx = (r() - 0.5) * 5, dy = -3 - r() * 6;
      wrapDraw(w, h, r() * w, r() * h, 10, (x, y) => {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + dx, y + dy);
        g.stroke();
      });
    }
  });

/** A timber beam with grain, a lit upper edge and the shadow it throws on the wall below. */
function beam(g: CanvasRenderingContext2D, r: Rand, x0: number, y0: number, x1: number, y1: number, wd: number) {
  const line = (style: string, width: number, ox = 0, oy = 0) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x0 + ox, y0 + oy);
    g.lineTo(x1 + ox, y1 + oy);
    g.stroke();
  };
  line("rgba(40,30,20,0.22)", wd + 6, 1.5, 3);
  line("#3c342c", wd);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  for (let i = 0; i < 5; i++) {
    const o = (r() - 0.5) * wd * 0.8;
    const v = r() < 0.5 ? 28 : 74;
    line(rgb(v, v * 0.85, v * 0.7, 0.35), 1 + r(), nx * o, ny * o);
  }
  line("rgba(255,236,206,0.10)", 2, -nx * wd * 0.35, -ny * wd * 0.35);
  line("rgba(0,0,0,0.25)", 2, nx * wd * 0.42, ny * wd * 0.42);
}

/** Lime plaster with dark timber framing; one tile is 4 m wide and 3 m tall. */
export const plasterTex = () =>
  make("plaster", 512, 384, (g, w, h, r) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#ded2be");
    grad.addColorStop(0.7, "#d3c5ad");
    grad.addColorStop(1, "#a3957c");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    wash(g, w, h, r, 40, (r) => (r() < 0.6 ? rgb(120, 108, 88, 0.06) : rgb(255, 250, 238, 0.08)), [20, 70], [10, 34]);
    speckle(g, w, h, r, 2400, 150, 235, 2.6, 0.22);
    // hairline cracks and patched plaster
    for (let i = 0; i < 9; i++) {
      let x = r() * w, y = r() * h;
      g.strokeStyle = "rgba(70,58,44,0.35)";
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 18;
        y += 4 + r() * 10;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle = rgb(232, 222, 204, 0.5);
      g.beginPath();
      g.ellipse(r() * w, r() * h, 10 + r() * 22, 6 + r() * 12, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    // damp creeping up from the ground
    const damp = g.createLinearGradient(0, h * 0.78, 0, h);
    damp.addColorStop(0, "rgba(70,74,48,0)");
    damp.addColorStop(1, "rgba(70,74,48,0.28)");
    g.fillStyle = damp;
    g.fillRect(0, h * 0.78, w, h * 0.22);
    beam(g, r, 0, 6, w, 6, 14);
    beam(g, r, 0, h * 0.52, w, h * 0.52, 12);
    beam(g, r, 0, h - 8, w, h - 8, 16);
    for (const x of [6, w / 3, (2 * w) / 3]) beam(g, r, x, 0, x, h, 13);
    beam(g, r, 6, h * 0.52, w / 3, h - 8, 10);
    beam(g, r, (2 * w) / 3, h * 0.52, w / 3 + 20, h - 8, 10);
    beam(g, r, w / 3, 6, (2 * w) / 3, h * 0.52, 9);
  });

/** Widths that fill `total` exactly, so a course of blocks or shingles closes on itself. */
function courses(r: Rand, total: number, lo: number, hi: number) {
  const out: number[] = [];
  let acc = 0;
  while (acc < total - lo) {
    const s = lo + r() * (hi - lo);
    out.push(s);
    acc += s;
  }
  const k = total / acc;
  return out.map((s) => s * k);
}

/** Bone-stone blocks with mortar: each block bevelled, chipped and lit from the upper left. */
export const stoneTex = (tint: "bone" | "grey" | "dark" = "bone") =>
  make("stone_" + tint, 512, 512, (g, w, h, r) => {
    const base = tint === "bone" ? [200, 190, 172] : tint === "grey" ? [150, 148, 140] : [92, 86, 80];
    g.fillStyle = rgb(base[0] * 0.5, base[1] * 0.5, base[2] * 0.5);
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, r, 2500, 40, 150, 2, 0.25);
    const rows = 8;
    const rh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = r() * w;
      for (const bw of courses(r, w, 52, 118)) {
        const seed = Math.floor(r() * 1e9);
        const y = row * rh;
        wrapDraw(w, h, x, y, bw + 4, (bx, by) => stoneBlock(g, rng(seed), bx, by, bw, rh, base));
        x += bw;
      }
    }
    // moss in the lower joints, soot streaks from above
    wash(g, w, h, r, 22, () => rgb(80, 100, 56, 0.16), [18, 60], [5, 14]);
    for (let i = 0; i < 12; i++) {
      const x = r() * w, len = 40 + r() * 120, wd = 3 + r() * 8;
      const st = g.createLinearGradient(0, 0, 0, len);
      st.addColorStop(0, "rgba(30,26,22,0.16)");
      st.addColorStop(1, "rgba(30,26,22,0)");
      g.fillStyle = st;
      wrapDraw(w, h, x, r() * h, len, (px, py) => {
        g.save();
        g.translate(px, py);
        g.fillRect(0, 0, wd, len);
        g.restore();
      });
    }
  });

function stoneBlock(g: CanvasRenderingContext2D, r: Rand, x: number, y: number, bw: number, bh: number, base: number[]) {
  const ins = 2.5 + r() * 1.5;
  const j = () => (r() - 0.5) * 3;
  const x0 = x + ins + j(), y0 = y + ins + j(), x1 = x + bw - ins + j(), y1 = y + bh - ins + j();
  const path = () => {
    g.beginPath();
    g.roundRect(x0, y0, x1 - x0, y1 - y0, 4 + r() * 6);
  };
  const v = 0.78 + r() * 0.34;
  const warm = (r() - 0.5) * 12;
  const fill = g.createLinearGradient(x0, y0, x1, y1);
  fill.addColorStop(0, rgb(base[0] * v * 1.08 + warm, base[1] * v * 1.08, base[2] * v * 1.06 - warm));
  fill.addColorStop(1, rgb(base[0] * v * 0.84 + warm, base[1] * v * 0.84, base[2] * v * 0.82 - warm));
  path();
  g.fillStyle = fill;
  g.fill();
  g.save();
  path();
  g.clip();
  // pitted face
  for (let i = 0; i < 70; i++) {
    const c = r() < 0.5 ? 0 : 255;
    g.fillStyle = rgb(c, c, c, 0.05 + r() * 0.07);
    g.beginPath();
    g.ellipse(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1 + r() * 5, 1 + r() * 3, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // a chip or crack on some blocks
  if (r() < 0.35) {
    let cx = x0 + r() * (x1 - x0), cy = y0;
    g.strokeStyle = "rgba(30,24,20,0.45)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(cx, cy);
    while (cy < y1) {
      cx += (r() - 0.5) * 10;
      cy += 4 + r() * 8;
      g.lineTo(cx, cy);
    }
    g.stroke();
  }
  if (r() < 0.3) {
    g.fillStyle = "rgba(20,16,12,0.3)";
    g.beginPath();
    const cx = r() < 0.5 ? x0 : x1, cy = y0 + r() * (y1 - y0);
    g.ellipse(cx, cy, 4 + r() * 6, 3 + r() * 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  // bevel: light along the top and left, shade along the bottom and right
  g.lineWidth = 2;
  g.strokeStyle = "rgba(255,246,228,0.22)";
  g.beginPath();
  g.moveTo(x0 + 3, y1 - 3);
  g.lineTo(x0 + 1, y0 + 4);
  g.quadraticCurveTo(x0 + 1, y0 + 1, x0 + 4, y0 + 1);
  g.lineTo(x1 - 3, y0 + 1);
  g.stroke();
  g.strokeStyle = "rgba(0,0,0,0.3)";
  g.beginPath();
  g.moveTo(x1 - 1, y0 + 3);
  g.lineTo(x1 - 1, y1 - 4);
  g.quadraticCurveTo(x1 - 1, y1 - 1, x1 - 4, y1 - 1);
  g.lineTo(x0 + 3, y1 - 1);
  g.stroke();
}

/** Reed thatch laid in courses: each course's cut ends overhang the shadow of the next. */
export const thatchTex = () =>
  make("thatch", 512, 512, (g, w, h, r) => {
    g.fillStyle = "#4e3e26";
    g.fillRect(0, 0, w, h);
    const course = 64;
    for (let cy = h - course; cy >= 0; cy -= course) {
      // shadow band under this course's ends
      const sh = g.createLinearGradient(0, 0, 0, 20);
      sh.addColorStop(0, "rgba(20,14,8,0.55)");
      sh.addColorStop(1, "rgba(20,14,8,0)");
      g.fillStyle = sh;
      wrapDraw(w, h, 0, cy + course - 6, 24, (_, py) => {
        g.save();
        g.translate(0, py);
        g.fillRect(0, 0, w, 20);
        g.restore();
      });
      for (let i = 0; i < 1100; i++) {
        const x = r() * w;
        const top = cy + r() * 20 - 14;
        const len = course - 2 + r() * 16 - (top - cy);
        const v = 0.62 + r() * 0.55;
        const sun = r() < 0.08 ? 1.25 : 1;
        const lean = (r() - 0.5) * 5;
        const col = rgb(176 * v * sun, 142 * v * sun, 86 * v, 0.85);
        const lw = 0.8 + r() * 1.4;
        wrapDraw(w, h, x, top, course + 20, (px, py) => {
          const grd = g.createLinearGradient(0, py, 0, py + len);
          grd.addColorStop(0, "rgba(40,30,18,0.9)");
          grd.addColorStop(0.35, col);
          grd.addColorStop(1, col);
          g.strokeStyle = grd;
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + lean, py + len);
          g.stroke();
        });
      }
      // bright cut ends along the course edge
      for (let i = 0; i < 260; i++) {
        const v = 0.85 + r() * 0.35;
        g.fillStyle = rgb(200 * v, 168 * v, 108 * v, 0.7);
        const x = r() * w, s = 1 + r() * 1.6;
        wrapDraw(w, h, x, cy + course + 8 + (r() - 0.5) * 5, 4, (px, py) => g.fillRect(px, py, s, s));
      }
    }
    // weathering: grey sun-bleach and green damp
    wash(g, w, h, r, 26, (r) => (r() < 0.5 ? rgb(170, 166, 150, 0.08) : rgb(70, 86, 44, 0.1)), [40, 110], [20, 60]);
  });

/** Split-oak shingles, staggered, each with grain, a split or two, and lichen. */
export const shingleTex = () =>
  make("shingle", 512, 512, (g, w, h, r) => {
    g.fillStyle = "#1e1a16";
    g.fillRect(0, 0, w, h);
    const rowH = 42;
    const rows = Math.round(h / rowH);
    const rh = h / rows;
    // lower rows first: each upper row lies over the head of the one below it
    for (let row = rows - 1; row >= 0; row--) {
      let x = r() * w;
      const y = row * rh;
      for (const sw of courses(r, w, 30, 54)) {
        const seed = Math.floor(r() * 1e9);
        wrapDraw(w, h, x, y, sw + 10, (sx, sy) => shingle(g, rng(seed), sx, sy, sw, rh));
        x += sw;
      }
    }
  });

function shingle(g: CanvasRenderingContext2D, r: Rand, x: number, y: number, sw: number, rh: number) {
  const top = y;
  const bot = y + rh + (r() - 0.5) * 3;
  const x0 = x + 1, x1 = x + sw - 1;
  // shadow thrown on the row below
  g.fillStyle = "rgba(0,0,0,0.45)";
  g.fillRect(x0 + 1, bot - 1, sw - 2, 6);
  const v = 0.72 + r() * 0.5;
  const tone = r() < 0.5 ? [78, 66, 54] : [88, 74, 58];
  const grd = g.createLinearGradient(0, top, 0, bot);
  grd.addColorStop(0, rgb(tone[0] * v * 0.6, tone[1] * v * 0.6, tone[2] * v * 0.6));
  grd.addColorStop(0.75, rgb(tone[0] * v, tone[1] * v, tone[2] * v));
  grd.addColorStop(1, rgb(tone[0] * v * 1.15, tone[1] * v * 1.12, tone[2] * v * 1.08));
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(x0, top);
  g.lineTo(x1, top);
  g.lineTo(x1, bot - 3);
  g.quadraticCurveTo(x1, bot, x1 - 3, bot);
  g.lineTo(x0 + 3, bot);
  g.quadraticCurveTo(x0, bot, x0, bot - 3);
  g.closePath();
  g.fill();
  // grain
  for (let i = 0; i < 6; i++) {
    const gx = x0 + 2 + r() * (sw - 4);
    g.strokeStyle = rgb(30, 24, 18, 0.25 + r() * 0.2);
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(gx, top);
    g.bezierCurveTo(gx + (r() - 0.5) * 3, top + rh * 0.5, gx + (r() - 0.5) * 3, bot - rh * 0.3, gx + (r() - 0.5) * 2, bot);
    g.stroke();
  }
  if (r() < 0.3) {
    const gx = x0 + 4 + r() * (sw - 8);
    g.strokeStyle = "rgba(10,8,6,0.75)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(gx, bot);
    g.lineTo(gx + (r() - 0.5) * 3, bot - rh * (0.3 + r() * 0.4));
    g.stroke();
  }
  // worn lit lip
  g.fillStyle = "rgba(255,236,200,0.12)";
  g.fillRect(x0 + 2, bot - 3, sw - 6, 2);
  if (r() < 0.3) {
    g.fillStyle = rgb(110 + r() * 40, 124 + r() * 30, 70, 0.5);
    g.beginPath();
    g.ellipse(x0 + r() * sw, bot - r() * rh * 0.5, 3 + r() * 6, 2 + r() * 4, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

/** Vertical boards with grain, knots, butt joints and nail heads. */
export const planksTex = (tone: "dark" | "warm" = "warm") =>
  make("planks_" + tone, 512, 512, (g, w, h, r) => {
    const base = tone === "dark" ? [70, 58, 46] : [118, 92, 64];
    g.fillStyle = rgb(base[0] * 0.3, base[1] * 0.3, base[2] * 0.3);
    g.fillRect(0, 0, w, h);
    const n = 6;
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = i * pw + 2, x1 = (i + 1) * pw - 2;
      const v = 0.78 + r() * 0.36;
      const across = g.createLinearGradient(x0, 0, x1, 0);
      across.addColorStop(0, rgb(base[0] * v * 0.82, base[1] * v * 0.82, base[2] * v * 0.82));
      across.addColorStop(0.25, rgb(base[0] * v * 1.06, base[1] * v * 1.06, base[2] * v * 1.04));
      across.addColorStop(0.8, rgb(base[0] * v, base[1] * v, base[2] * v));
      across.addColorStop(1, rgb(base[0] * v * 0.72, base[1] * v * 0.72, base[2] * v * 0.72));
      g.fillStyle = across;
      g.fillRect(x0, 0, x1 - x0, h);
      g.save();
      g.beginPath();
      g.rect(x0, 0, x1 - x0, h);
      g.clip();
      // grain: wavy lines that meet themselves top and bottom
      for (let k = 0; k < 26; k++) {
        const x = x0 + r() * (x1 - x0);
        const amp = 1 + r() * 4, ph = r() * 6.28, f = 1 + Math.floor(r() * 3);
        const dark = r() < 0.7;
        g.strokeStyle = dark ? rgb(base[0] * 0.5, base[1] * 0.5, base[2] * 0.5, 0.25 + r() * 0.3) : rgb(base[0] * 1.35, base[1] * 1.3, base[2] * 1.25, 0.18);
        g.lineWidth = 0.6 + r() * 1.1;
        g.beginPath();
        for (let y = 0; y <= h; y += 8) {
          const px = x + Math.sin((y / h) * Math.PI * 2 * f + ph) * amp;
          if (y === 0) g.moveTo(px, y);
          else g.lineTo(px, y);
        }
        g.stroke();
      }
      // knots, with the grain rings around them
      const knots = r() < 0.6 ? 1 + Math.floor(r() * 2) : 0;
      for (let k = 0; k < knots; k++) {
        const kx = x0 + 8 + r() * (x1 - x0 - 16), ky = r() * h, kr = 3 + r() * 4;
        wrapDraw(w, h, kx, ky, 24, (px, py) => {
          for (let ring = 3; ring >= 1; ring--) {
            g.strokeStyle = rgb(base[0] * 0.45, base[1] * 0.42, base[2] * 0.4, 0.3);
            g.lineWidth = 1;
            g.beginPath();
            g.ellipse(px, py, kr + ring * 3, (kr + ring * 3) * 2.2, 0, 0, Math.PI * 2);
            g.stroke();
          }
          g.fillStyle = rgb(base[0] * 0.38, base[1] * 0.32, base[2] * 0.28);
          g.beginPath();
          g.ellipse(px, py, kr, kr * 1.5, 0, 0, Math.PI * 2);
          g.fill();
        });
      }
      g.restore();
      // a butt joint where one board ends and the next begins, nailed either side
      const jy = r() * h;
      wrapDraw(w, h, x0, jy, 20, (px, py) => {
        g.fillStyle = "rgba(14,10,8,0.85)";
        g.fillRect(px, py, x1 - x0, 2);
        g.fillStyle = "rgba(255,236,206,0.1)";
        g.fillRect(px, py + 2, x1 - x0, 1);
        for (const ny of [py - 9, py + 11]) nail(g, px + (x1 - x0) / 2, ny);
      });
      // edge shadow into the gap
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.fillRect(x1 - 2, 0, 2, h);
    }
  });

function nail(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = "rgba(60,30,14,0.35)";
  g.beginPath();
  g.ellipse(x + 0.5, y + 2.5, 3, 4.5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#2a2420";
  g.beginPath();
  g.arc(x, y, 2.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(220,210,190,0.35)";
  g.beginPath();
  g.arc(x - 0.7, y - 0.7, 0.9, 0, Math.PI * 2);
  g.fill();
}

/** Furrowed bark: ridges that wander but close on themselves, fissures between them. */
export const barkTex = (pale = false) =>
  make(pale ? "bark_pale" : "bark", 256, 512, (g, w, h, r) => {
    const base = pale ? [196, 188, 172] : [112, 96, 78];
    g.fillStyle = rgb(base[0] * (pale ? 0.85 : 0.4), base[1] * (pale ? 0.85 : 0.4), base[2] * (pale ? 0.85 : 0.4));
    g.fillRect(0, 0, w, h);
    const ridges = pale ? 9 : 16;
    for (let i = 0; i < ridges; i++) {
      const x = (i / ridges) * w + r() * 6;
      const wd = (w / ridges) * (0.55 + r() * 0.35);
      const f1 = 1 + Math.floor(r() * 3), f2 = 3 + Math.floor(r() * 4);
      const p1 = r() * 6.28, p2 = r() * 6.28, a1 = 3 + r() * 6, a2 = 1 + r() * 2;
      const v = 0.75 + r() * 0.45;
      const sway = (y: number) => Math.sin((y / h) * Math.PI * 2 * f1 + p1) * a1 + Math.sin((y / h) * Math.PI * 2 * f2 + p2) * a2;
      wrapDraw(w, h, x, 0, wd + 12, (px) => {
        g.beginPath();
        for (let y = 0; y <= h; y += 8) g.lineTo(px + sway(y), y);
        for (let y = h; y >= 0; y -= 8) g.lineTo(px + sway(y) + wd * (0.8 + 0.2 * Math.sin(y * 0.05 + p2)), y);
        g.closePath();
        const across = g.createLinearGradient(px, 0, px + wd, 0);
        across.addColorStop(0, rgb(base[0] * v * 1.18, base[1] * v * 1.15, base[2] * v * 1.1));
        across.addColorStop(0.6, rgb(base[0] * v, base[1] * v, base[2] * v));
        across.addColorStop(1, rgb(base[0] * v * 0.7, base[1] * v * 0.7, base[2] * v * 0.7));
        g.fillStyle = across;
        g.fill();
      });
    }
    // cross-cracks breaking the ridges into plates
    for (let i = 0; i < (pale ? 70 : 110); i++) {
      g.fillStyle = pale ? "rgba(40,36,30,0.7)" : "rgba(26,20,14,0.55)";
      const s = pale ? 6 + r() * 16 : 3 + r() * 8, t = pale ? 1.5 + r() * 2 : 1 + r() * 1.5;
      wrapDraw(w, h, r() * w, r() * h, s + 2, (x, y) => g.fillRect(x, y, s, t));
    }
    speckle(g, w, h, r, 1600, 30, 220, 1.6, 0.15);
    // moss and lichen toward the foot of the trunk
    for (let i = 0; i < 40; i++) {
      g.fillStyle = r() < 0.75 ? rgb(86, 108, 58, 0.2) : rgb(170, 176, 140, 0.22);
      const rx = 6 + r() * 16, ry = 5 + r() * 18;
      wrapDraw(w, h, r() * w, h * 0.62 + r() * h * 0.38, 30, (x, y) => {
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      });
    }
  });

/** A cluster of leaves on transparent ground, for alpha-tested foliage cards. */
export const leafTex = (kind: "oak" | "beech" | "pine" | "bush" = "oak") =>
  make("leaf_" + kind, 256, 256, (g, w, h, r) => paintLeaves(g, w, h, r, kind), { repeat: false });

/** All foliage in one texture: oak, beech, pine, bush quadrants, plus a solid patch that trunks sample. */
export const foliageTex = () =>
  make("foliage", 512, 512, (g, w, h, r) => {
    g.clearRect(0, 0, w, h);
    const quads: [string, number, number][] = [["oak", 0, 256], ["beech", 256, 256], ["pine", 0, 0], ["bush", 256, 0]];
    for (const [k, x, y] of quads) {
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, 256, 256);
      g.clip();
      paintLeaves(g, 256, 256, r, k as "oak");
      g.restore();
    }
    g.fillStyle = "rgb(214,206,194)";
    g.fillRect(0, h - 12, 12, 12);
  }, { repeat: false });

function paintLeaves(g: CanvasRenderingContext2D, w: number, h: number, r: Rand, kind: "oak" | "beech" | "pine" | "bush") {
  const palettes: Record<string, number[][]> = {
    oak: [[96, 120, 58], [124, 144, 68], [150, 160, 76], [82, 104, 50], [172, 168, 84]],
    beech: [[138, 156, 72], [164, 176, 84], [118, 138, 62], [188, 184, 96]],
    pine: [[62, 86, 58], [78, 104, 66], [52, 74, 52], [96, 116, 72]],
    bush: [[92, 116, 56], [114, 136, 64], [80, 98, 50], [140, 150, 74]],
  };
  const pal = palettes[kind];
  const cx = w / 2;
  const cy = h / 2;
  const count = kind === "pine" ? 460 : 340;
  for (let i = 0; i < count; i++) {
    // the first leaves laid down are the inner, shaded ones; later ones sit on top in the light
    const t = i / count;
    const a = r() * Math.PI * 2;
    const rad = Math.sqrt(r()) * (w * 0.46) * (0.55 + t * 0.45);
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const c = pal[Math.floor(r() * pal.length)];
    const depth = 0.55 + t * 0.5;
    const shade = (0.7 + (1 - y / h) * 0.4 + r() * 0.1) * depth;
    g.save();
    g.translate(x, y);
    g.rotate(a + (r() - 0.5));
    if (kind === "pine") {
      g.fillStyle = rgb(c[0] * shade, c[1] * shade, c[2] * shade);
      g.fillRect(-1.1, -10, 2.4, 20);
      if (t > 0.5) {
        g.fillStyle = rgb(c[0] * shade * 1.3, c[1] * shade * 1.3, c[2] * shade * 1.2, 0.6);
        g.fillRect(-1.1, -10, 1, 12);
      }
    } else {
      const s = (kind === "beech" ? 8 : 9) * (0.6 + r() * 0.5);
      const sy = s * 0.46;
      g.fillStyle = rgb(c[0] * shade, c[1] * shade, c[2] * shade);
      g.beginPath();
      g.moveTo(-s, 0);
      g.quadraticCurveTo(-s * 0.2, -sy * 1.4, s, 0);
      g.quadraticCurveTo(-s * 0.2, sy * 1.4, -s, 0);
      g.fill();
      if (t > 0.35) {
        // sunlit upper half and a midrib
        g.fillStyle = rgb(Math.min(255, c[0] * shade * 1.3), Math.min(255, c[1] * shade * 1.28), c[2] * shade * 1.1, 0.55);
        g.beginPath();
        g.moveTo(-s, 0);
        g.quadraticCurveTo(-s * 0.2, -sy * 1.4, s, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = rgb(c[0] * shade * 0.6, c[1] * shade * 0.6, c[2] * shade * 0.5, 0.6);
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(-s * 0.9, 0);
        g.lineTo(s * 0.85, 0);
        g.stroke();
      }
    }
    g.restore();
  }
}

export const fernTex = () =>
  make("fern", 128, 256, (g, w, h, r) => {
    g.clearRect(0, 0, w, h);
    const cx = w / 2;
    g.strokeStyle = "#4b5a32";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, h);
    g.quadraticCurveTo(cx + 6, h / 2, cx - 4, 6);
    g.stroke();
    for (let i = 0; i < 26; i++) {
      const t = i / 26;
      const y = h - t * (h - 10);
      const x = cx + Math.sin(t * 2) * 4;
      const len = (1 - t) * 44 + 8;
      const v = 0.8 + r() * 0.4;
      g.fillStyle = rgb(84 * v, 108 * v, 52 * v);
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + side * len * 0.6, y - 10, x + side * len, y - 4 - t * 6);
        g.quadraticCurveTo(x + side * len * 0.5, y + 2, x, y + 4);
        g.fill();
      }
    }
  }, { repeat: false });

export const wheatTex = () =>
  make("wheat", 128, 256, (g, w, h, r) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = 8 + r() * (w - 16);
      const top = 20 + r() * 60;
      const v = 0.8 + r() * 0.35;
      g.strokeStyle = rgb(170 * v, 146 * v, 80 * v);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, h);
      g.quadraticCurveTo(x + (r() - 0.5) * 10, (top + h) / 2, x + (r() - 0.5) * 8, top);
      g.stroke();
      g.fillStyle = rgb(206 * v, 170 * v, 92 * v);
      g.beginPath();
      g.ellipse(x, top, 3.2, 12, (r() - 0.5) * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat: false });

export const wallpaperTex = () =>
  make("wallpaper", 256, 256, (g, w, h, r) => {
    g.fillStyle = "#cdbca2";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      g.fillStyle = "rgba(142,47,47,0.55)";
      g.fillRect(x + 4, 0, 14, h);
      g.fillStyle = "rgba(184,115,51,0.45)";
      g.fillRect(x + 22, 0, 4, h);
    }
    for (let i = 0; i < 10; i++) {
      const x = 38 + (i % 4) * 64;
      const y = 30 + Math.floor(i / 4) * 90 + (i % 2) * 40;
      g.fillStyle = "rgba(60,52,44,0.35)";
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
        const b = a + Math.PI / 5;
        g.lineTo(x + Math.cos(b) * 4, y + Math.sin(b) * 4);
      }
      g.fill();
    }
    speckle(g, w, h, r, 900, 80, 200, 3, 0.2);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(40,30,20,0)");
    grad.addColorStop(1, "rgba(40,30,20,0.35)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = "rgba(30,24,18,0.25)";
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 30 + r() * 80);
    }
  });

/** Painted nursery planking for the castle outside: cream and red, faded. */
export const nurseryPaintTex = () =>
  make("nurserypaint", 256, 256, (g, w, h, r) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#cbbba0" : "#8a3a33";
      g.fillRect(i * 32, 0, 32, h);
    }
    speckle(g, w, h, r, 2000, 60, 240, 3, 0.25);
    for (let i = 0; i < 50; i++) {
      g.fillStyle = "rgba(220,205,180,0.55)";
      g.fillRect(r() * w, r() * h, 4 + r() * 18, 2 + r() * 5);
    }
    for (let i = 0; i < 8; i++) {
      g.fillStyle = "rgba(0,0,0,0.5)";
      g.fillRect(i * 32, 0, 2, h);
    }
  });

/** Irregular laid flagstones: a wrapped cell pattern, each stone domed and worn, set in dark grit. */
export const flagstoneTex = () =>
  make("flagstone", 512, 512, (g, w, h, r) => {
    const cells = 5;
    const s = w / cells;
    const pts: { x: number; y: number; v: number; warm: number }[] = [];
    for (let j = 0; j < cells; j++)
      for (let i = 0; i < cells; i++)
        pts.push({ x: (i + 0.2 + r() * 0.6) * s, y: (j + 0.2 + r() * 0.6) * s, v: 0.72 + r() * 0.38, warm: (r() - 0.5) * 14 });
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const ci = Math.floor(x / s), cj = Math.floor(y / s);
        let d1 = 1e9, d2 = 1e9, best = 0, bx = 0, by = 0;
        for (let oj = -1; oj <= 1; oj++)
          for (let oi = -1; oi <= 1; oi++) {
            const ii = ci + oi, jj = cj + oj;
            const p = pts[((jj + cells) % cells) * cells + ((ii + cells) % cells)];
            const px = p.x + Math.floor(ii / cells) * w, py = p.y + Math.floor(jj / cells) * h;
            const dd = Math.hypot(x - px, y - py);
            if (dd < d1) {
              d2 = d1;
              d1 = dd;
              best = ((jj + cells) % cells) * cells + ((ii + cells) % cells);
              bx = px;
              by = py;
            } else if (dd < d2) d2 = dd;
          }
        const edge = (d2 - d1) * 0.5;
        const k = (y * w + x) * 4;
        const p = pts[best];
        if (edge < 3.2) {
          const m = 52 + ((x * 7 + y * 13) % 17);
          d[k] = m * 1.02;
          d[k + 1] = m * 0.95;
          d[k + 2] = m * 0.86;
        } else {
          // domed stone: lit toward the upper left, darker where it dips into the joint
          const dome = Math.min(1, (edge - 3.2) / 10);
          const lx = (x - bx) / s, ly = (y - by) / s;
          const light = 0.86 + dome * 0.14 - (lx + ly) * 0.12 * (1 - dome * 0.4);
          const lip = edge < 5.5 ? (ly < 0 || lx < 0 ? 1.12 : 0.78) : 1;
          const v = p.v * light * lip;
          d[k] = Math.min(255, 150 * v + p.warm);
          d[k + 1] = Math.min(255, 140 * v);
          d[k + 2] = Math.min(255, 124 * v - p.warm * 0.5);
        }
        d[k + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    speckle(g, w, h, r, 5000, 50, 220, 2, 0.18);
    wash(g, w, h, r, 30, (r) => (r() < 0.6 ? rgb(40, 34, 28, 0.08) : rgb(90, 104, 60, 0.1)), [20, 70], [12, 40]);
    // scuffs and cracks across a few stones
    for (let i = 0; i < 14; i++) {
      let x = 60 + r() * (w - 120), y = 60 + r() * (h - 120);
      const pts2: [number, number][] = [[x, y]];
      for (let k = 0; k < 5; k++) {
        x += (r() - 0.5) * 22;
        y += (r() - 0.5) * 22;
        pts2.push([x, y]);
      }
      g.strokeStyle = "rgba(30,24,20,0.4)";
      g.lineWidth = 1;
      g.beginPath();
      pts2.forEach(([px, py], n) => (n ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.stroke();
    }
  });

export const blockTex = (letter: string, color: string) =>
  make("block_" + letter + color, 128, 128, (g, w, h, r) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e4d7c3";
    g.lineWidth = 8;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#e4d7c3";
    g.font = "bold 76px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(letter, w / 2, h / 2 + 4);
    speckle(g, w, h, r, 500, 40, 230, 3, 0.25);
  });

export const waterNormalTex = () =>
  make("waternormal", 256, 256, (g, w, h, r) => {
    const img = g.createImageData(w, h);
    const hgt = new Float32Array(w * h);
    for (let k = 0; k < 40; k++) {
      const fx = 1 + Math.floor(r() * 6);
      const fy = 1 + Math.floor(r() * 6);
      const ph = r() * Math.PI * 2;
      const amp = 1 / (fx + fy);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) hgt[y * w + x] += Math.sin(((x * fx + y * fy) / w) * Math.PI * 2 + ph) * amp;
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const l = hgt[y * w + ((x - 1 + w) % w)];
        const rr = hgt[y * w + ((x + 1) % w)];
        const u = hgt[((y - 1 + h) % h) * w + x];
        const d = hgt[((y + 1) % h) * w + x];
        let nx = (l - rr) * 2;
        let ny = (u - d) * 2;
        const len = Math.hypot(nx, ny, 1);
        nx /= len;
        ny /= len;
        const i = (y * w + x) * 4;
        img.data[i] = (nx * 0.5 + 0.5) * 255;
        img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
        img.data[i + 2] = (1 / len) * 255;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  }, { color: false });

export const glowTex = () =>
  make("glow", 64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }, { repeat: false });

/** Vertical fade for honey light shafts. */
export const shaftTex = () =>
  make("shaft", 64, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.2, "rgba(255,255,255,0.8)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const side = g.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, "rgba(0,0,0,1)");
    side.addColorStop(0.3, "rgba(0,0,0,0)");
    side.addColorStop(0.7, "rgba(0,0,0,0)");
    side.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = side;
    g.fillRect(0, 0, w, h);
  }, { repeat: false });

export const bannerTex = () =>
  make("banner", 128, 256, (g, w, h) => {
    g.fillStyle = "#2f3a4a";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d7a441";
    g.beginPath();
    g.arc(w / 2, h * 0.4, 30, Math.PI, 0);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      g.fillRect(w / 2 + Math.cos(a) * 36 - 2, h * 0.4 + Math.sin(a) * 36 - 6, 4, 12);
    }
    g.fillRect(w / 2 - 34, h * 0.4 + 6, 68, 4);
    g.fillStyle = "#1c1916";
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(w / 2, h - 40);
    g.lineTo(w, h);
    g.fill();
  }, { repeat: false });

export const signTex = (mark: "anvil" | "bench" | "hive" | "bed" | "east" | "north" | "trade") =>
  make("sign_" + mark, 128, 64, (g, w, h, r) => {
    g.fillStyle = "#6e5436";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = "rgba(40,30,20,0.4)";
      g.beginPath();
      const y = r() * h;
      g.moveTo(0, y);
      g.lineTo(w, y + (r() - 0.5) * 6);
      g.stroke();
    }
    g.fillStyle = "#2a2018";
    g.strokeStyle = "#2a2018";
    g.lineWidth = 5;
    g.lineCap = "round";
    const cx = w / 2;
    const cy = h / 2;
    g.beginPath();
    if (mark === "anvil") {
      g.moveTo(cx - 26, cy - 8); g.lineTo(cx + 26, cy - 8); g.lineTo(cx + 14, cy + 2); g.lineTo(cx + 8, cy + 14);
      g.lineTo(cx - 8, cy + 14); g.lineTo(cx - 12, cy + 2); g.closePath(); g.fill();
    } else if (mark === "bench") {
      g.moveTo(cx - 28, cy - 4); g.lineTo(cx + 28, cy - 4); g.moveTo(cx - 20, cy - 4); g.lineTo(cx - 24, cy + 16);
      g.moveTo(cx + 20, cy - 4); g.lineTo(cx + 24, cy + 16); g.moveTo(cx - 6, cy - 14); g.lineTo(cx + 10, cy - 14); g.stroke();
    } else if (mark === "hive") {
      for (let i = 0; i < 4; i++) { g.moveTo(cx - 18 + i * 3, cy + 14 - i * 8); g.lineTo(cx + 18 - i * 3, cy + 14 - i * 8); }
      g.stroke();
    } else if (mark === "bed") {
      g.moveTo(cx - 26, cy + 10); g.lineTo(cx + 26, cy + 10); g.moveTo(cx - 26, cy - 10); g.lineTo(cx - 26, cy + 16);
      g.moveTo(cx - 16, cy); g.lineTo(cx + 22, cy); g.stroke();
    } else if (mark === "trade") {
      g.arc(cx - 12, cy, 10, 0, Math.PI * 2); g.moveTo(cx + 22, cy); g.arc(cx + 12, cy, 10, 0, Math.PI * 2); g.stroke();
    } else {
      const dx = mark === "east" ? 1 : 0;
      const dy = mark === "north" ? -1 : 0;
      g.moveTo(cx - dx * 24, cy - dy * 18); g.lineTo(cx + dx * 24, cy + dy * 18);
      g.moveTo(cx + dx * 24 + dy * 0, cy + dy * 18); g.lineTo(cx + dx * 12 - dy * 10, cy + dy * 6 - dx * 10);
      g.moveTo(cx + dx * 24, cy + dy * 18); g.lineTo(cx + dx * 12 + dy * 10, cy + dy * 6 + dx * 10);
      g.stroke();
    }
  }, { repeat: false });

/** Soft round sprite used by the particle shader. */
export const dotTex = () =>
  make("dot", 32, 32, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.6)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }, { repeat: false, color: false });
