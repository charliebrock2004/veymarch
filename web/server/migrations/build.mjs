// Writes the SQL an existing realm needs for MP-03 (the runner lease), cut verbatim from schema.sql.
// vm_heartbeat also reports MP-10's vm_content(), so that function travels with it.
//   node server/migrations/build.mjs          rewrite MP-03_runner_lease.sql
// rpc.test.mjs checks the file is current, and that it brings a realm built without it up to date.
import { readFileSync, writeFileSync } from "node:fs";

const here = new URL(".", import.meta.url);
export const FILE = new URL("./MP-03_runner_lease.sql", here);
export const NAMING_FILE = new URL("./MP-10d_name_dead.sql", here);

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
  const legacyHeartbeat = fn("vm_heartbeat").replace("    'naming', vm_naming(p_world, p_char),\n", "");
  return [
    "-- MP-03 runner lease: what a realm built before it needs. Cut from web/server/schema.sql by",
    "-- web/server/migrations/build.mjs; do not edit by hand. Safe to run more than once. Running the",
    "-- whole of schema.sql does the same and more.",
    "begin;",
    ...["run_zone text", "run_cid text", "run_until timestamptz"].map((c) => cut(src, `alter table vm_members add column if not exists ${c};`, /;\s*$/)),
    ...["vm_lease_ms", "vm_lease_of", "vm_claim_runner", "vm_content"].map(fn),
    "do $$\nbegin\n  if to_regprocedure('public.vm_naming(uuid,uuid)') is null then\n    execute $heartbeat$\n" +
      legacyHeartbeat.replaceAll("$$", "$legacy$") + "\n$heartbeat$;\n  end if;\nend $$;",
    fn("vm_leave"),
    "-- the client may call vm_claim_runner; everything internal stays closed",
    "do $$\n" + cut(src, "declare f record; api text[] := array[", /^end \$\$;\s*$/),
    "commit;",
    "",
  ].join("\n\n");
}

export function buildNaming(src = readFileSync(new URL("../schema.sql", here), "utf8")) {
  return [
    "-- MP-10d: naming the dead. Requires the MP-03 runner lease and Chapter II content.",
    "-- Generated from schema.sql by web/server/migrations/build.mjs. Safe to apply twice.",
    "begin;",
    cut(src, "alter table vm_worlds add column if not exists named_graves ", /;\s*$/),
    cut(src, "alter table vm_members add column if not exists carried_name ", /;\s*$/),
    ...["vm_graves", "vm_naming", "vm_enter_internal", "vm_heartbeat", "vm_take_name", "vm_name_dead"].map((name) =>
      cut(src, `create or replace function ${name}(`)),
    "do $$\n" + cut(src, "declare f record; api text[] := array[", /^end \$\$;\s*$/),
    "commit;",
  ].join("\n\n") + "\n";
}

if (import.meta.url === new URL(process.argv[1], "file://").href) {
  writeFileSync(FILE, build());
  writeFileSync(NAMING_FILE, buildNaming());
  console.log("wrote " + FILE.pathname);
  console.log("wrote " + NAMING_FILE.pathname);
}
