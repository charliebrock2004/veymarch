// P0-04: every file under web/public must have a row in Docs/art/ASSET_REGISTER.csv, and every row a file.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(web, "public");
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [relative(pub, join(d, e.name)).split("\\").join("/")]));
const rows = readFileSync(join(web, "..", "Docs", "art", "ASSET_REGISTER.csv"), "utf8").trim().split("\n").slice(1);
const listed = new Set(rows.map((r) => r.split(",")[0]));
const files = new Set(walk(pub));
const unregistered = [...files].filter((f) => !listed.has(f));
const missing = [...listed].filter((f) => !files.has(f));
const blank = rows.filter((r) => r.split(",").slice(0, 3).some((c) => !c.trim())).map((r) => r.split(",")[0]);
for (const f of unregistered) console.error(`unregistered asset: web/public/${f}`);
for (const f of missing) console.error(`registered but absent: web/public/${f}`);
for (const f of blank) console.error(`row without source or licence: ${f}`);
console.log(`${files.size} files, ${listed.size} registered`);

// every package in the lockfile states a licence, and it is one already accepted in THIRD_PARTY_NOTICES.md
const OK = new Set(["MIT", "ISC", "0BSD", "BSD-2-Clause", "BSD-3-Clause", "Apache-2.0", "OFL-1.1", "MPL-2.0", "CC-BY-4.0", "CC0-1.0"]);
const lock = JSON.parse(readFileSync(join(web, "package-lock.json"), "utf8")).packages;
let unlicensed = 0;
const counts = {};
for (const [path, v] of Object.entries(lock)) {
  if (!path) continue;
  let lic = v.license;
  if (!lic) try { lic = JSON.parse(readFileSync(join(web, path, "package.json"), "utf8")).license; } catch { /* not installed on this platform */ }
  if (!lic && v.optional) continue;
  const parts = String(lic ?? "").replace(/[()]/g, "").split(/ OR | AND /);
  if (!lic || !parts.some((x) => OK.has(x))) { console.error(`dependency licence not accepted: ${path} (${lic ?? "none stated"})`); unlicensed++; }
  counts[lic] = (counts[lic] ?? 0) + 1;
}
console.log("dependency licences:", Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(", "));
process.exit(unregistered.length || missing.length || blank.length || unlicensed ? 1 : 0);
