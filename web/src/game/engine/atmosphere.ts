import * as THREE from "three";
import { tag } from "./tag";
import { shared } from "./kit";

export type AtmosphereProfile = { fog: number; fogMix: number; shafts: number; haze: number; weatherTint: number };
export const ATMOSPHERE: Record<string, AtmosphereProfile> = {
  over: { fog: 0.006, fogMix: 0.22, shafts: 0.9, haze: 0.05, weatherTint: 0xffffff },
  kingdom: { fog: 0.0048, fogMix: 0.3, shafts: 0.62, haze: 0.035, weatherTint: 0xfff4e2 },
  mire: { fog: 0.031, fogMix: 0.84, shafts: 0.28, haze: 0.2, weatherTint: 0xd7e6d0 },
  keep: { fog: 0.018, fogMix: 0.9, shafts: 0.14, haze: 0.12, weatherTint: 0xdce4ef },
  waste: { fog: 0.016, fogMix: 0.72, shafts: 0.2, haze: 0.14, weatherTint: 0xe6e1d9 },
};

export type WeatherKind = "clear" | "rain" | "snow" | "ash";
export type WeatherBiome = "temperate" | "mire" | "frost" | "waste";
export type WeatherGrade = { tint: number; haze: number; lift: number; intensity: number; wind: number };
type WeatherProfile = { intensity: number; fall: number; wind: number; gust: number; haze: number; tint: number; lightning: number; colour: number };
const WEATHER: Record<WeatherKind, WeatherProfile> = {
  clear: { intensity: 0, fall: 0, wind: 0.12, gust: 0, haze: 0, tint: 0xffffff, lightning: 0, colour: 0xffffff },
  rain: { intensity: 1, fall: 18, wind: 0.55, gust: 0.3, haze: 0.08, tint: 0xdce9f0, lightning: 0.42, colour: 0xb9d3e5 },
  snow: { intensity: 0.86, fall: 1.65, wind: 0.42, gust: 0.22, haze: 0.12, tint: 0xe8eef0, lightning: 0.05, colour: 0xf2f5ed },
  ash: { intensity: 0.7, fall: 0.72, wind: 0.7, gust: 0.4, haze: 0.16, tint: 0xe6e1d9, lightning: 0.08, colour: 0xd1c0ab },
};

/** Camera-anchored, fixed-budget weather. Foliage shaders consume shared.wind. */
export class WeatherScaffold {
  readonly root = tag(new THREE.Group(), "fx");
  private readonly rain: THREE.LineSegments;
  private readonly snow: THREE.Points;
  private readonly ash: THREE.Points;
  private readonly lightning: THREE.LineSegments;
  private readonly rainPos: Float32Array;
  private readonly snowPos: Float32Array;
  private readonly ashPos: Float32Array;
  private kind: WeatherKind = "clear";
  private biome: WeatherBiome = "temperate";
  private intensity = 0;
  private wind = 0.12;
  private elapsed = 0;
  private nextLightning = 5;
  private flash = 0;
  constructor(private readonly quality: string, private readonly onLightning?: (amount: number) => void) {
    const n = quality === "low" ? 80 : quality === "medium" ? 150 : 240;
    this.rainPos = new Float32Array(n * 6);
    this.snowPos = new Float32Array(Math.floor(n * 1.35) * 3);
    this.ashPos = new Float32Array(Math.floor(n * 0.95) * 3);
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3));
    this.rain = tag(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: WEATHER.rain.colour, transparent: true, opacity: 0, depthWrite: false, fog: false })), "fx");
    this.rain.frustumCulled = false; this.root.add(this.rain);
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(this.snowPos, 3));
    this.snow = tag(new THREE.Points(sg, new THREE.PointsMaterial({ color: WEATHER.snow.colour, size: quality === "low" ? 0.14 : 0.2, transparent: true, opacity: 0, depthWrite: false, fog: false })), "fx");
    this.snow.frustumCulled = false; this.root.add(this.snow);
    const ag = new THREE.BufferGeometry(); ag.setAttribute("position", new THREE.BufferAttribute(this.ashPos, 3));
    this.ash = tag(new THREE.Points(ag, new THREE.PointsMaterial({ color: WEATHER.ash.colour, size: quality === "low" ? 0.1 : 0.14, transparent: true, opacity: 0, depthWrite: false, fog: false })), "fx");
    this.ash.frustumCulled = false; this.root.add(this.ash);
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(84), 3));
    this.lightning = tag(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xfff4cf, transparent: true, opacity: 0, depthWrite: false, fog: false })), "fx");
    this.lightning.frustumCulled = false; this.root.add(this.lightning);
  }
  setWeather(kind: WeatherKind, biome: WeatherBiome = this.biome) { this.kind = kind; this.biome = biome; }
  setBiome(biome: WeatherBiome) { this.biome = biome; }
  grade(): WeatherGrade {
    const p = WEATHER[this.kind];
    const biomeHaze = this.biome === "mire" ? 0.08 : this.biome === "waste" ? 0.06 : this.biome === "frost" ? 0.04 : 0;
    return { tint: p.tint, haze: (p.haze + biomeHaze) * this.intensity, lift: -((p.haze + biomeHaze) * this.intensity) * 0.08, intensity: this.intensity, wind: this.wind };
  }
  state() { return { kind: this.kind, biome: this.biome, intensity: this.intensity, wind: this.wind, lightning: this.flash }; }
  update(dt: number, center: THREE.Vector3, time: number) {
    this.elapsed += Math.max(0, dt);
    const p = WEATHER[this.kind];
    const biomeScale = this.biome === "mire" && this.kind === "rain" ? 1.25 : this.biome === "frost" && this.kind === "snow" ? 1.18 : this.biome === "waste" && this.kind === "ash" ? 1.3 : 1;
    const targetIntensity = p.intensity * biomeScale;
    this.intensity += (targetIntensity - this.intensity) * Math.min(1, dt * 2.4);
    const gust = 0.72 + 0.28 * Math.sin(time * 0.37 + Math.sin(time * 0.11) * 2);
    this.wind += ((p.wind + p.gust * gust) * (0.75 + this.intensity * 0.25) - this.wind) * Math.min(1, dt * 1.7);
    shared.time.value = time; shared.wind.value = 0.72 + this.wind * 0.9;
    const windX = Math.sin(time * 0.17) * this.wind * 0.75, windZ = Math.cos(time * 0.13) * this.wind * 0.55, radius = 13;
    if (this.kind === "rain") {
      for (let i = 0; i < this.rainPos.length; i += 6) { const j = i / 6; const x = ((j * 17.31 + time * windX * 2) % 26) - 13; const z = ((j * 29.17 + time * windZ * 1.7) % 26) - 13; const y = 12 - ((time * p.fall + j * 2.7) % 14); this.rainPos[i] = center.x + x; this.rainPos[i + 1] = center.y + y; this.rainPos[i + 2] = center.z + z; this.rainPos[i + 3] = this.rainPos[i] - windX * 0.55; this.rainPos[i + 4] = this.rainPos[i + 1] - 1.1; this.rainPos[i + 5] = this.rainPos[i + 2] - windZ * 0.55; }
      (this.rain.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    }
    if (this.kind === "snow") {
      for (let i = 0; i < this.snowPos.length; i += 3) { const j = i / 3; this.snowPos[i] = center.x + ((j * 13.7 + time * windX) % (radius * 2)) - radius + Math.sin(time * 0.7 + j) * 0.8; this.snowPos[i + 1] = center.y + 10 - ((time * p.fall + j * 0.23) % 12); this.snowPos[i + 2] = center.z + ((j * 19.1 + time * windZ) % (radius * 2)) - radius; }
      (this.snow.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    }
    if (this.kind === "ash") {
      for (let i = 0; i < this.ashPos.length; i += 3) { const j = i / 3; this.ashPos[i] = center.x + ((j * 11.7 + time * windX * 1.8) % (radius * 2)) - radius; this.ashPos[i + 1] = center.y + 8 - ((time * p.fall + j * 0.19) % 10); this.ashPos[i + 2] = center.z + ((j * 17.1 + time * windZ * 1.5) % (radius * 2)) - radius; }
      (this.ash.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    }
    (this.rain.material as THREE.LineBasicMaterial).opacity = this.intensity * (this.quality === "low" ? 0.2 : 0.3);
    (this.snow.material as THREE.PointsMaterial).opacity = this.kind === "snow" ? this.intensity * 0.68 : 0;
    (this.ash.material as THREE.PointsMaterial).opacity = this.kind === "ash" ? this.intensity * 0.45 : 0;
    this.rain.visible = this.intensity > 0.01 && this.kind === "rain"; this.snow.visible = this.intensity > 0.01 && this.kind === "snow"; this.ash.visible = this.intensity > 0.01 && this.kind === "ash";
    this.updateLightning(dt, center, p.lightning, time);
  }
  private updateLightning(dt: number, center: THREE.Vector3, chance: number, time: number) {
    this.flash = Math.max(0, this.flash - dt * 5); (this.lightning.material as THREE.LineBasicMaterial).opacity = this.flash;
    if (chance <= 0 || this.intensity < 0.45 || this.elapsed < this.nextLightning) { this.lightning.visible = this.flash > 0; return; }
    this.nextLightning = this.elapsed + 4.5 + (Math.sin(this.elapsed * 1.91) * 0.5 + 0.5) * 6.5; this.flash = 0.82;
    const pos = this.lightning.geometry.getAttribute("position") as THREE.BufferAttribute, a = pos.array as Float32Array;
    const ox = center.x + Math.sin(time * 0.6) * 8, oz = center.z + Math.cos(time * 0.5) * 8;
    for (let b = 0; b < 7; b++) { const sx = ox + (b - 3) * 0.18, sz = oz + (b % 2) * 0.35, mx = sx + Math.sin(b * 4.1 + time) * 1.4, mz = sz + Math.cos(b * 2.7 + time) * 1.1, ex = mx + Math.sin(b * 3.3 + 0.7) * 0.8, ez = mz + Math.cos(b * 4.5) * 0.7, o = b * 6; a[o] = sx; a[o + 1] = center.y + 11; a[o + 2] = sz; a[o + 3] = mx; a[o + 4] = center.y + 6.2 + b * 0.22; a[o + 5] = mz; a[o + 6] = mx; a[o + 7] = center.y + 6.2 + b * 0.22; a[o + 8] = mz; a[o + 9] = ex; a[o + 10] = center.y + 2.2; a[o + 11] = ez; }
    pos.needsUpdate = true; this.lightning.visible = true; this.onLightning?.(this.flash);
  }
}
