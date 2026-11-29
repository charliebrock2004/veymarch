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
process.exit(unregistered.length || missing.length || blank.length ? 1 : 0);
