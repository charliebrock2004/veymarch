import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { SFX, LOOPS, sfxFiles, loopFile, level, type SfxId } from "./samples.ts";

const pub = join(dirname(fileURLToPath(import.meta.url)), "../../public");

test("every recorded effect and bed has both delivery files", () => {
  const want: string[] = [];
  for (const id of Object.keys(SFX) as SfxId[]) want.push(...sfxFiles(id));
  for (const id of LOOPS) want.push(loopFile(id));
  for (const base of want)
    for (const ext of ["opus", "m4a"]) {
      const f = join(pub, `${base}.${ext}`);
      assert.ok(existsSync(f) && statSync(f).size > 500, `${base}.${ext} missing or empty`);
    }
});

test("no stray files under audio/sfx or audio/amb", () => {
  const known = new Set<string>();
  for (const id of Object.keys(SFX) as SfxId[]) for (const b of sfxFiles(id)) known.add(b.split("/").pop()!);
  for (const id of LOOPS) known.add(loopFile(id).split("/").pop()!);
  for (const dir of ["audio/sfx", "audio/amb"])
    for (const f of readdirSync(join(pub, dir))) assert.ok(known.has(f.replace(/\.(opus|m4a)$/, "")), `${dir}/${f} is not declared in samples.ts`);
});

test("level follows the loud part of a take, not its silence", () => {
  const make = (amp: number, pad: number) => {
    const n = 4800 + pad;
    const d = new Float32Array(n);
    for (let i = 0; i < 4800; i++) d[i] = amp * Math.sin(i * 0.3);
    return { numberOfChannels: 1, sampleRate: 48000, length: n, getChannelData: () => d };
  };
  // the same hit with a second of silence after it reads the same
  assert.ok(Math.abs(level(make(0.5, 0)) - level(make(0.5, 48000))) < 1e-3);
  // twice the amplitude reads twice as loud
  assert.ok(Math.abs(level(make(0.5, 0)) / level(make(0.25, 0)) - 2) < 1e-3);
});
