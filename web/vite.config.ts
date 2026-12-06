import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

// GX-B02: KTX2Loader fetches the Basis transcoder by fixed file name from one directory. The two files are served from
// three's own copy at /basis/ (dev) and written to dist/basis/ (build), so nothing is fetched from another host.
const BASIS = ["basis_transcoder.js", "basis_transcoder.wasm"];
const basisFile = (name: string) => readFileSync(fileURLToPath(new URL(`./node_modules/three/examples/jsm/libs/basis/${name}`, import.meta.url)));
function basisTranscoder(): Plugin {
  return {
    name: "veyr-basis-transcoder",
    configureServer(server) {
      server.middlewares.use("/basis", (req, res, next) => {
        const name = BASIS.find((n) => req.url?.split("?")[0] === `/${n}`);
        if (!name) return next();
        res.setHeader("Content-Type", name.endsWith(".wasm") ? "application/wasm" : "text/javascript");
        res.end(basisFile(name));
      });
    },
    generateBundle() {
      for (const name of BASIS) this.emitFile({ type: "asset", fileName: `basis/${name}`, source: basisFile(name) });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), basisTranscoder()],
  // single player runs the realm's SQL in the browser (PGlite ships its own wasm and data files)
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  build: {
    // three.js and the procedural world are one lazily loaded chunk (~230 kB gzipped)
    chunkSizeWarningLimit: 1200,
  },
});
