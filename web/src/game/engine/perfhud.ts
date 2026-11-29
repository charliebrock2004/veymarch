import type * as THREE from "three";

export interface PerfSample {
  t: number;
  fps: number;
  p50: number;
  p95: number;
  p99: number;
  calls: number;
  tris: number;
  geos: number;
  tex: number;
  progs: number;
  heapMB: number | null;
  tier: string;
}

const KEY = "veyrmarch.perfhud";

/** Frame-time percentiles and renderer counts, shown as an overlay and recordable to a JSON file. */
export function createPerfHud(renderer: THREE.WebGLRenderer, tier: () => string) {
  const ms = new Float32Array(240);
  let n = 0;
  let head = 0;
  let acc = 0;
  let el: HTMLPreElement | null = null;
  let on = false;
  const downgrades: { t: number; from: string; to: string }[] = [];
  let rec: { until: number; next: number; samples: PerfSample[]; done: (s: PerfSample[]) => void } | null = null;

  const sample = (): PerfSample => {
    const a = Array.from(ms.subarray(0, n)).sort((x, y) => x - y);
    const at = (q: number) => (a.length ? +a[Math.min(a.length - 1, Math.floor(q * a.length))].toFixed(2) : 0);
    const mean = a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
    const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    const i = renderer.info;
    return {
      t: Math.round(performance.now()),
      fps: mean ? +(1000 / mean).toFixed(1) : 0,
      p50: at(0.5),
      p95: at(0.95),
      p99: at(0.99),
      calls: i.render.calls,
      tris: i.render.triangles,
      geos: i.memory.geometries,
      tex: i.memory.textures,
      progs: i.programs?.length ?? 0,
      heapMB: heap ? +(heap / 1048576).toFixed(1) : null,
      tier: tier(),
    };
  };

  const set = (v: boolean) => {
    on = v;
    localStorage.setItem(KEY, v ? "1" : "0");
    if (v && !el) {
      el = document.createElement("pre");
      el.className = "vm-perfhud";
      document.body.appendChild(el);
    } else if (!v && el) {
      el.remove();
      el = null;
    }
  };
  if (localStorage.getItem(KEY) === "1") set(true);

  return {
    get on() {
      return on;
    },
    set,
    sample,
    downgrades: () => downgrades.slice(),
    downgrade(from: string, to: string) {
      downgrades.push({ t: Math.round(performance.now()), from, to });
    },
    /** call once per rendered frame with the real time since the last one, in seconds */
    frame(real: number) {
      ms[head] = real * 1000;
      head = (head + 1) % ms.length;
      if (n < ms.length) n++;
      acc += real;
      if (acc < 0.5 && !(rec && performance.now() >= rec.next)) return;
      const s = sample();
      if (acc >= 0.5) {
        acc = 0;
        if (el)
          el.textContent =
            `${s.fps} fps  ${s.tier}\n` +
            `frame ${s.p50} / ${s.p95} / ${s.p99} ms\n` +
            `calls ${s.calls}  tris ${s.tris}\n` +
            `tex ${s.tex}  geo ${s.geos}  prog ${s.progs}` +
            (s.heapMB === null ? "" : `\nheap ${s.heapMB} MB`) +
            (downgrades.length ? `\nstepped down ${downgrades.length}×` : "");
      }
      if (rec && s.t >= rec.next) {
        rec.samples.push(s);
        rec.next += 1000;
        if (s.t >= rec.until) {
          const r = rec;
          rec = null;
          r.done(r.samples);
        }
      }
    },
    /** one sample a second for `seconds`, then a JSON download; resolves with the same object */
    log(seconds = 60, download = true) {
      return new Promise<{ ua: string; dpr: number; size: [number, number]; downgrades: typeof downgrades; samples: PerfSample[] }>((resolve) => {
        const t = performance.now();
        rec = {
          until: t + seconds * 1000,
          next: t + 1000,
          samples: [],
          done: (samples) => {
            const c = renderer.domElement;
            const out = { ua: navigator.userAgent, dpr: renderer.getPixelRatio(), size: [c.width, c.height] as [number, number], downgrades: downgrades.slice(), samples };
            if (download) {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
              a.download = `veyrmarch-perf-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 10000);
            }
            resolve(out);
          },
        };
      });
    },
    dispose() {
      el?.remove();
      el = null;
    },
  };
}
