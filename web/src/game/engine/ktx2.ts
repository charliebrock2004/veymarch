import * as THREE from "three";
import type { GLTFLoaderPlugin, GLTFParser } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { ff } from "../../ui/flags";
import { KTX2_MANIFEST } from "./ktx2-manifest";

/**
 * GX-B02. KTX2 (Basis) textures: transcoded in a worker to whatever compressed format the GPU has, so a map costs a
 * fraction of its RGBA size in memory. Off unless `veyrmarch.ff.ktx2` is "1"; then a model whose atlas has a KTX2 file
 * (ktx2-manifest.ts, written by scripts/build-textures.mjs) takes that instead of the image inside its .glb.
 * Low loads the 512 px file, Medium and High the 1k one. The size is chosen when a model loads and is not re-chosen
 * if the quality setting changes later. Any failure falls back to the embedded image.
 */
let ktx2: KTX2Loader | null = null;
let size = "1k";
const stats = { enabled: false, size, loaded: [] as string[], failed: [] as string[] };

export function initKtx2(renderer: THREE.WebGLRenderer, quality: string) {
  if (!ff("ktx2")) return;
  // the transcoder is part of the build (vite.config.ts writes it to /basis/), never fetched from another host
  ktx2 = new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}basis/`).setWorkerLimit(2).detectSupport(renderer);
  size = quality === "low" ? "512" : "1k";
  stats.enabled = true;
  stats.size = size;
}

export const ktx2Stats = () => ({ ...stats, loaded: [...stats.loaded], failed: [...stats.failed] });

const FILTER: Record<number, THREE.TextureFilter> = {
  9728: THREE.NearestFilter, 9729: THREE.LinearFilter, 9984: THREE.NearestMipmapNearestFilter,
  9985: THREE.LinearMipmapNearestFilter, 9986: THREE.NearestMipmapLinearFilter, 9987: THREE.LinearMipmapLinearFilter,
};
const WRAP: Record<number, THREE.Wrapping> = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };

type TextureDef = { sampler?: number; source?: number; name?: string; extensions?: { EXT_texture_webp?: { source: number } } };
type SamplerDef = { magFilter?: number; minFilter?: number; wrapS?: number; wrapT?: number };

/** The GLTFLoader plugin for one model, or undefined when KTX2 is off or the model has no KTX2 textures. */
export function ktx2Plugin(modelUrl: string): ((parser: GLTFParser) => GLTFLoaderPlugin) | undefined {
  const entry = KTX2_MANIFEST[modelUrl.replace(/^\//, "")];
  const loader = ktx2;
  if (!loader || !entry) return undefined;
  return (parser) => ({
    name: "VEYR_ktx2_atlas",
    loadTexture(index: number) {
      const file = entry[index]?.[size] ?? entry[index]?.["1k"];
      if (!file) return null;
      const def = parser.json.textures[index] as TextureDef;
      const sampler = ((parser.json.samplers ?? [])[def.sampler ?? -1] ?? {}) as SamplerDef;
      return loader.loadAsync(`${import.meta.env.BASE_URL}${file}`).then(
        (tex) => {
          tex.name = def.name ?? "";
          tex.magFilter = (FILTER[sampler.magFilter ?? 9729] ?? THREE.LinearFilter) as THREE.MagnificationTextureFilter;
          // a compressed texture cannot have mips generated on the GPU: use them only if the file carries them
          tex.minFilter = tex.mipmaps.length > 1 ? (FILTER[sampler.minFilter ?? 9987] ?? THREE.LinearMipmapLinearFilter) : THREE.LinearFilter;
          tex.wrapS = WRAP[sampler.wrapS ?? 10497] ?? THREE.RepeatWrapping;
          tex.wrapT = WRAP[sampler.wrapT ?? 10497] ?? THREE.RepeatWrapping;
          parser.associations.set(tex, { textures: index });
          stats.loaded.push(file);
          return tex as THREE.Texture;
        },
        (e) => {
          console.warn(`KTX2 ${file} failed, using the image in ${modelUrl}:`, e);
          stats.failed.push(file);
          return parser.loadTextureImage(index, def.extensions?.EXT_texture_webp?.source ?? def.source ?? 0, parser.textureLoader);
        },
      );
    },
  });
}
