// A local realm for development and tests: the realm SQL in PGlite behind POST /rpc/<fn>, and a
// WebSocket relay that mimics Realtime broadcast + presence. Open the game with ?realm=local.
//   node server/dev-server.mjs [--port 8787] [--data ./.realm-data]
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { openDb } from "./db.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const port = Number(arg("--port", process.env.PORT || 8787));
const db = await openDb(arg("--data", undefined));

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS" };

const server = createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    return res.end();
  }
  // test helper (local server only): put an item in a character's bag
  if (req.method === "POST" && req.url === "/dev/give") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { char, def, n = 1, equip = false } = JSON.parse(body);
        await db.pg.query("select vm_add_item($1::uuid, $2, $3)", [char, def, n]);
        if (equip) await db.pg.query("select vm_equip_def($1::uuid, $2)", [char, def]);
        res.writeHead(200, { ...cors, "content-type": "application/json" });
        res.end("{}");
      } catch (e) {
        res.writeHead(400, cors);
        res.end(String(e?.message ?? e));
      }
    });
    return;
  }
  // Test harness only: a character that has finished Chapter I (every quest that does not wait on The Black Keep
  // done and paid, level 14) in a world where Finlay has fallen, so a test can begin at the Chapter II road.
  // With `content: 1` it instead takes the Chapter II rows out, to stand for a realm seeded before Chapter II.
  if (req.method === "POST" && req.url === "/dev/chapter") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { char, world, content } = JSON.parse(body);
        if (content === 1) await db.pg.exec("delete from vm_quests where id in ('q_wasteland', 'q_last_rites')");
        if (char) {
          await db.pg.query(
            `delete from vm_items
             where character_id = $1::uuid
               and def in (
                 select loot.item->>0
                 from vm_bosses b
                 cross join lateral jsonb_array_elements(b.rewards) as loot(item)
                 where b.id = 'grave_king'
               )`, [char]);
          await db.pg.query(
            `update vm_characters c set xp = greatest(c.xp, 8840), updated_at = now(),
               quests = c.quests || coalesce((select jsonb_object_agg(q.id, jsonb_build_object('s', jsonb_array_length(q.def->'steps'), 'b', 0, 'done', true))
                                               from vm_quests q where not coalesce(q.def->'requires', '[]'::jsonb) ? 'q_keep'), '{}'::jsonb)
             where c.id = $1::uuid`, [char]);
          await db.pg.query("select vm_sync_stats($1::uuid)", [char]);
        }
        if (world) await db.pg.query(
          `update vm_worlds set flags = flags || '{"finlay": true}'::jsonb,
                                boss = jsonb_set(boss, '{finlay}', coalesce(boss->'finlay', '{}'::jsonb) || '{"dead": true, "hp": 0}'::jsonb)
           where id = $1::uuid`, [world]);
        res.writeHead(200, { ...cors, "content-type": "application/json" });
        res.end("{}");
      } catch (e) {
        res.writeHead(400, cors);
        res.end(String(e?.message ?? e));
      }
    });
    return;
  }
  // Test harness only: discard healing drops acquired after a baseline snapshot.
  if (req.method === "POST" && req.url === "/dev/discard-loot") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { char, kind, before = [] } = JSON.parse(body);
        const baseline = new Map();
        for (const entry of Array.isArray(before) ? before : []) {
          const i = String(entry).lastIndexOf(":");
          if (i < 1) continue;
          const def = String(entry).slice(0, i);
          const n = Number(String(entry).slice(i + 1));
          if (Number.isFinite(n) && n > 0) baseline.set(def, (baseline.get(def) ?? 0) + n);
        }
        const { rows: loot } = await db.pg.query(
          `select distinct l.item
             from vm_loot l
             join vm_item_defs d on d.id = l.item
            where l.kind = $1 and d.kind = 'consumable' and d.heal > 0`,
          [kind],
        );
        const removed = {};
        for (const { item } of loot) {
          const { rows: [current] } = await db.pg.query(
            "select coalesce(sum(count), 0)::int as count from vm_items where character_id = $1::uuid and def = $2",
            [char, item],
          );
          const n = Number(current.count) - (baseline.get(item) ?? 0);
          if (n > 0) {
            await db.pg.query("select vm_take_item($1::uuid, $2, $3)", [char, item, n]);
            removed[item] = n;
          }
        }
        res.writeHead(200, { ...cors, "content-type": "application/json" });
        res.end(JSON.stringify({ removed }));
      } catch (e) {
        res.writeHead(400, cors);
        res.end(String(e?.message ?? e));
      }
    });
    return;
  }
  // Test harness only (this server never runs in production): put a character's saved position
  // somewhere, as if it had walked there, so a test can skip the walk.
  if (req.method === "POST" && req.url === "/dev/place") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
      try {
        const { char, x, z, zone } = JSON.parse(body);
        const hasZone = (await db.pg.query("select 1 from information_schema.columns where table_name = 'vm_members' and column_name = 'zone'")).rows.length > 0;
        if (hasZone) await db.pg.query("update vm_members set x = $2, z = $3, zone = $4, dungeon = ($4 = 'castle'), pos_at = now(), last_seen = now() where character_id = $1::uuid", [char, x, z, zone]);
        else await db.pg.query("update vm_members set x = $2, z = $3, dungeon = ($4 = 'castle'), pos_at = now(), last_seen = now() where character_id = $1::uuid", [char, x, z, zone]);
        res.writeHead(200, { ...cors, "content-type": "application/json" });
        res.end("{}");
      } catch (e) {
        res.writeHead(400, cors);
        res.end(String(e?.message ?? e));
      }
    });
    return;
  }
  const m = /^\/rpc\/([a-z_]+)$/.exec(req.url || "");
  if (req.method !== "POST" || !m) {
    res.writeHead(404, cors);
    return res.end();
  }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", async () => {
    let args = {};
    try {
      args = body ? JSON.parse(body) : {};
    } catch {
      res.writeHead(400, { ...cors, "content-type": "application/json" });
      return res.end(JSON.stringify({ error: "bad json" }));
    }
    try {
      const data = await db.rpc(m[1], args);
      res.writeHead(200, { ...cors, "content-type": "application/json" });
      res.end(JSON.stringify({ data }));
    } catch (e) {
      res.writeHead(400, { ...cors, "content-type": "application/json" });
      res.end(JSON.stringify({ error: String(e?.message ?? e) }));
    }
  });
});

/** topic -> Set<socket>; socket.meta is its presence */
const topics = new Map();
let sent = 0;
const wss = new WebSocketServer({ server });
const presence = (topic) => {
  const set = topics.get(topic);
  if (!set) return;
  const list = [...set].filter((s) => s.meta).map((s) => s.meta);
  const msg = JSON.stringify({ t: "presence", list });
  for (const s of set) s.send(msg);
};
wss.on("connection", (ws) => {
  ws.on("message", (raw) => {
    let m;
    try {
      m = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (m.t === "join" && typeof m.topic === "string") {
      ws.topic = m.topic;
      if (!topics.has(m.topic)) topics.set(m.topic, new Set());
      topics.get(m.topic).add(ws);
      presence(m.topic);
    } else if (m.t === "track" && ws.topic) {
      ws.meta = m.meta;
      presence(ws.topic);
    } else if (m.t === "send" && ws.topic) {
      const msg = JSON.stringify({ t: "m", payload: m.payload });
      for (const s of topics.get(ws.topic) ?? []) if (s !== ws && s.readyState === 1) {
        s.send(msg);
        sent++;
      }
    }
  });
  ws.on("close", () => {
    const set = ws.topic && topics.get(ws.topic);
    if (set) {
      set.delete(ws);
      presence(ws.topic);
    }
  });
});

setInterval(() => {
  if (process.env.REALM_STATS && sent) console.log(`relay: ${(sent / 10).toFixed(1)} deliveries/s`);
  sent = 0;
}, 10000).unref();

server.listen(port, () => console.log(`VEYRMARCH local realm on http://localhost:${port} (open the game with ?realm=local)`));
