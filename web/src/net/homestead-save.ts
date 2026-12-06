import type { Transaction } from "@electric-sql/pglite";
import { type BuildAction, type Homestead, PLOT, pieceKey, piecePoint, placementIssue, pointInPlot, price, readHomestead, removalIssue } from "../game/systems/homestead.ts";
import type { StackJson } from "./realm.ts";

type Query = Pick<Transaction, "query">;
const field = (char: string) => "homestead." + char;

export async function loadHomestead(db: Query, char: string) {
  const { rows } = await db.query<{ value: unknown }>("select v::jsonb as value from vm_solo_meta where k = $1", [field(char)]);
  return readHomestead(rows[0]?.value);
}

async function writePlot(db: Query, char: string, plot: Homestead) {
  await db.query("insert into vm_solo_meta (k, v) values ($1, $2) on conflict (k) do update set v = excluded.v", [field(char), JSON.stringify(plot)]);
}

export async function changeHomestead(db: Transaction, char: string, actor: { x: number; z: number }, action: BuildAction) {
  const plot = await loadHomestead(db, char);
  const { rows } = await db.query<{ items: StackJson[] }>("select vm_items_json($1) as items", [char]);
  const bag = rows[0].items;
  const target = action.type === "place" ? action.piece : plot.pieces.find((p) => pieceKey(p) === action.key);
  if (!target) throw new Error("That piece is no longer there.");
  const key = pieceKey(target);
  const at = piecePoint(target);
  const distance = Math.hypot(actor.x - at.x, actor.z - at.z);
  if (!pointInPlot(actor.x, actor.z, 2) || distance > (action.type === "place" || action.type === "remove" ? PLOT.reach : 2.8))
    throw new Error("Move closer to that piece.");
  const count = (id: string) => bag.reduce((n, s) => n + (s.def === id ? s.count : 0), 0);

  if (action.type === "place") {
    const issue = placementIssue(plot, target, count);
    if (issue) throw new Error(issue);
    for (const { id, n } of price(target.kind)) await db.query("select vm_take_item($1, $2, $3)", [char, id, n]);
    plot.pieces.push(target);
  } else if (action.type === "remove") {
    const issue = removalIssue(plot, target);
    if (issue) throw new Error(issue);
    for (const { id, n } of price(target.kind, true)) await db.query("select vm_add_item($1, $2, $3)", [char, id, n]);
    plot.pieces = plot.pieces.filter((p) => p !== target);
    delete plot.chests[key];
    if (plot.bed === key) plot.bed = null;
  } else if (action.type === "rest") {
    if (target.kind !== "bed") throw new Error("That is not a bedroll.");
    plot.bed = key;
  } else if (action.type === "deposit" || action.type === "withdraw") {
    if (target.kind !== "chest") throw new Error("That is not a chest.");
    const stock = plot.chests[key] ??= [];
    const slot = stock.find((s) => s.id === action.id);
    if (action.type === "deposit") {
      const stack = bag.find((s) => s.def === action.id && !s.equipped && !s.mod);
      if (!stack) throw new Error("You are not carrying a storable item of that type.");
      const { rows: defs } = await db.query<{ allowed: boolean }>("select not soulbound and kind <> 'key' as allowed from vm_item_defs where id = $1", [action.id]);
      if (!defs[0]?.allowed) throw new Error("Key items and heirlooms stay with you.");
      if (slot ? slot.n >= 99 : stock.length >= 16) throw new Error("No room in this chest.");
      await db.query("select vm_take_item($1, $2, 1, $3)", [char, action.id, stack.uid]);
      if (slot) slot.n++;
      else stock.push({ id: action.id, n: 1 });
    } else {
      if (!slot) throw new Error("That item is no longer in the chest.");
      const { rows: added } = await db.query<{ n: number }>("select vm_add_item($1, $2, 1) as n", [char, action.id]);
      if (added[0].n !== 1) throw new Error("Your bag has no room for that item.");
      if (--slot.n === 0) plot.chests[key] = stock.filter((s) => s !== slot);
    }
  }
  await writePlot(db, char, plot);
  return { plot, items: (await db.query<{ items: StackJson[] }>("select vm_items_json($1) as items", [char])).rows[0].items };
}

export function homesteadBed(plot: Homestead) {
  return plot.pieces.find((p) => p.kind === "bed" && pieceKey(p) === plot.bed);
}

export async function atHomesteadBench(db: Query, char: string, world: string) {
  const { rows } = await db.query<{ x: number | null; z: number | null; zone: string }>(
    "select x, z, zone from vm_members where character_id = $1 and world_id = $2 and left_at is null", [char, world]);
  const loc = rows[0];
  if (loc?.zone !== "over" || loc.x === null || loc.z === null || !pointInPlot(loc.x, loc.z, 2)) return;
  const x = loc.x;
  const z = loc.z;
  const plot = await loadHomestead(db, char);
  return plot.pieces.map((p) => p.kind === "bench" ? piecePoint(p) : null).find((p) => p && Math.hypot(x - p.x, z - p.z) <= 2.8) ?? undefined;
}
