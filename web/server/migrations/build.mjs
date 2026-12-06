// Writes the SQL an existing realm needs for MP-03 (the runner lease), cut verbatim from schema.sql.
//   node server/migrations/build.mjs          rewrite MP-03_runner_lease.sql
// rpc.test.mjs checks the file is current, and that it brings a realm built without it up to date.
import { readFileSync, writeFileSync } from "node:fs";

const here = new URL(".", import.meta.url);
export const FILE = new URL("./MP-03_runner_lease.sql", here);

/** The statement that starts at the line beginning with `start`, up to the line that ends it. */
function cut(src, start, end = /\$\$;\s*$/) {
  const lines = src.split("\n");
  const i = lines.findIndex((l) => l.startsWith(start));
  if (i < 0) throw new Error("not in schema.sql: " + start);
  let j = i;
  while (!end.test(lines[j])) j++;
  return lines.slice(i, j + 1).join("\n");
}

export function build(src = readFileSync(new URL("../schema.sql", here), "utf8")) {
  const fn = (name) => cut(src, `create or replace function ${name}(`);
  const claim = fn("vm_claim_runner").replace(/^  -- MP-05: issued IDs[^\n]*\n[\s\S]*?^  end if;\n/m, "");
  return [
    "-- MP-03 runner lease: what a realm built before it needs. Cut from web/server/schema.sql by",
    "-- web/server/migrations/build.mjs; do not edit by hand. Safe to run more than once. Running the",
    "-- whole of schema.sql does the same and more.",
    "begin;",
    ...["run_zone text", "run_cid text", "run_until timestamptz"].map((c) => cut(src, `alter table vm_members add column if not exists ${c};`, /;\s*$/)),
    fn("vm_lease_ms"), fn("vm_lease_of"), claim, fn("vm_heartbeat"), fn("vm_leave"),
    "-- the client may call vm_claim_runner; everything internal stays closed",
    "do $$\n" + cut(src, "declare f record; api text[] := array[", /^end \$\$;\s*$/),
    "commit;",
    "",
  ].join("\n\n");
}

if (import.meta.url === new URL(process.argv[1], "file://").href) {
  writeFileSync(FILE, build());
  console.log("wrote " + FILE.pathname);
}
