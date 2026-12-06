// MP-T1: the scenarios MPT-01..22 of Docs/programme/MULTIPLAYER_TEST_SPECIFICATION.md §3, run with real clients
// against the local realm. Every pass criterion in the specification is a check. A criterion that today's
// code gives no way to observe (a lease, n_locked, a revive pool) is a failed check that says so: nothing is
// marked passed that the script did not see pass. Failures are reported, not fixed (task MP-T1).
import { newPlayer, OX, sleep, until } from "./driver.mjs";
import { GRAVES } from "../../src/game/data/naming.ts";
import { MOB_SPAWNS } from "../../src/game/data/world.ts";

const BOSS = {
  cookie: { zone: "castle", x: 0, z: 104, r: 15, reach: 34, hp: 380, scale: 0.6, out: [0, 40] },
  boe: { zone: "kennel", x: 0, z: 116, r: 14, reach: 32, hp: 720, scale: 0.6, out: [0, 70] },
  finlay: { zone: "keep", x: 0, z: 124, r: 16, reach: 36, hp: 1500, scale: 0.65, out: [0, 70] },
  grave_king: { zone: "citadel", x: 0, z: 112, r: 16, reach: 36, hp: 2600, scale: 0.65, out: [0, 60] },
};
/** today's rule (bosses.ts bossHp, vm_boss_reset): each fighter past the first adds `scale` of the base */
const bossHp = (b, n) => Math.round(b.hp * (1 + b.scale * (n - 1)));
const SPOTS = [[3, -6], [-3, -6], [5, -3], [-5, -3]];
/** Added to every time limit: the driver reads state by polling four pages, which costs up to about this much. */
const SLACK = 500;
const all = (ps, fn) => Promise.all(ps.map(fn));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HIT = { p_heavy: true, p_fire: false, p_behind: false, p_perched: false, p_dizzy: false };
const canon = (v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : Array.isArray(v) ? v.map(canon) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const sortItems = (c) => c.items.map((i) => `${i.def}:${i.count}`).sort();

/** The server's boss JSON, read through a client heartbeat. */
async function serverBoss(p, id) {
  await p.V("beat");
  return (await p.encounter(id)).server;
}
/** Saves every fighter's arena position on the server before any client arrives. */
const intoArena = async (ps, id) => {
  const { zone, x, z } = BOSS[id];
  const spot = (i) => [x + SPOTS[i % 4][0], z + SPOTS[i % 4][1]];
  await all(ps, (p, i) => p.place(zone, ...spot(i)));
  return all(ps, (p, i) => p.arrive(zone, ...spot(i)));
};
/** Same zone, beyond the server's reach of the arena. */
const outOfArena = (ps, id) => all(ps, (p, i) => p.teleport(BOSS[id].zone, BOSS[id].out[0] + i * 1.5, BOSS[id].out[1]));
/** Waits until the client that runs the zone has the boss awake and past its intro. */
async function fightOn(ps, id, timeout = 40000) {
  return until(async () => {
    for (const p of ps) { const e = await p.encounter(id); if (e?.local && !e.local.puppet && e.local.fighting && !["intro", "dormant"].includes(e.local.st)) return p; }
    return null;
  }, { timeout, every: 300 });
}
/** The fight is quiet and the arena empty: wait for the runner to put the boss back to sleep (the server keeps a struck fight for 15 s). */
async function asleep(ps, id, timeout = 45000) {
  return until(async () => (await all(ps, (p) => p.encounter(id))).every((e) => !e?.local || e.local.puppet || e.local.st === "dormant"), { timeout, every: 500 });
}
/** Realm calls outside the client until the boss falls (used only to set a scene up, with a weapon from /dev/give). */
async function killByRpc(S, p, id, max = 200) {
  await S.stack.dev("give", { char: p.char, def: "wpn_grave_blade", n: 1, equip: true });
  let r = null;
  for (let i = 0; i < max; i++) {
    r = await p.rpc("vm_boss_hit", { ...HIT, p_boss: id });
    if (r.dead) break;
    await sleep(265);
  }
  return r;
}

export const SCENARIOS = [
  ["MPT-01", "Two players create and join", async (S) => {
    const A = await newPlayer(S.session, "Ada");
    S.A = A;
    S.check("A creates a world and is in it within 20 s of pressing Enter World", A.entered.joinMs !== null && A.entered.joinMs <= 20000, `${A.entered.joinMs} ms; code ${A.code}`);
    // the others load their pages to the code field now, so that their own joins are not slowed by page loads
    S.gates = {};
    S.joining = {};
    for (const name of ["Bel", "Cyr", "Dov", "Eve"]) {
      let ready, go;
      const atField = new Promise((r) => (ready = r));
      const release = new Promise((r) => (go = r));
      S.gates[name] = { atField, go };
      S.joining[name] = newPlayer(S.session, name, { code: A.code, gate: () => { ready(); return release; } });
      S.joining[name].catch(() => {});
    }
    await Promise.race([Promise.all(Object.values(S.gates).map((g) => g.atField)), sleep(150000)]);
    S.gates.Bel.go();
    const B = (S.B = await S.joining.Bel);
    const inAt = Date.now();
    S.check("B joins with the code within 20 s of pressing Join", !B.entered.refused && B.entered.joinMs <= 20000, `${B.entered.joinMs} ms`);
    const sees = async (p, q) => (await p.online()).peers.find((x) => x.name === q.name && x.visible && x.live);
    const seen = await until(async () => (await sees(A, B)) && (await sees(B, A)), { timeout: 15000, every: 150 });
    S.check("each sees the other's avatar within 3 s", seen.ok && Date.now() - inAt <= 3000 + SLACK, `${Date.now() - inAt} ms after B was in play`);
    const lookOk = async (p, q) => same((await p.net()).peers.find((x) => x.name === q.name)?.look, (await q.character()).look);
    S.check("each avatar has the look the server holds for that character", (await lookOk(A, B)) && (await lookOk(B, A)));
    const card = (await A.rpc("vm_profile")).worlds.find((w) => w.code === A.code);
    S.check("the world has 2 members on the server", card?.players === 2, `players ${card?.players}`);
  }],

  ["MPT-02", "Three players", async (S) => {
    S.gates.Cyr.go();
    const C = (S.C = await S.joining.Cyr);
    S.check("C joins", !C.entered.refused, `${C.entered.joinMs} ms`);
    const ps = [S.A, S.B, C];
    const seen = await until(async () => (await all(ps, async (p) => (await p.online()).peers.filter((x) => x.visible && x.live).length)).every((n) => n === 2), { timeout: 15000 });
    S.check("all three see the other two", seen.ok, `${seen.ms} ms`);
    // today's configured cap is Room.rate: 10 state bundles a second for two, 7 for three, 5 for four
    await sleep(1500);
    const before = ps.map((p) => p.msgs.out), t0 = Date.now();
    await sleep(6000);
    const secs = (Date.now() - t0) / 1000;
    const rates = ps.map((p, i) => (p.msgs.out - before[i]) / secs);
    const cap = (await S.A.net()).rate;
    S.check(`message rate per client is within the configured cap (${cap}/s for three)`, cap === 7 && rates.every((r) => r <= cap * 1.15 + 0.5), rates.map((r) => r.toFixed(1)).join(", ") + " sent/s");
  }],

  ["MPT-03", "Four players and the cap", async (S) => {
    S.gates.Dov.go();
    const D = (S.D = await S.joining.Dov);
    S.check("D joins", !D.entered.refused, `${D.entered.joinMs} ms`);
    S.gates.Eve.go();
    const E = await S.joining.Eve;
    S.check("E is refused with a plain message", !!E.entered.refused && /four players/i.test(E.entered.refused) && !/exception|error|\{|sql/i.test(E.entered.refused), JSON.stringify(E.entered.refused ?? null));
    const card = (await S.A.rpc("vm_profile")).worlds.find((w) => w.code === S.A.code);
    S.check("seats = 4", card?.players === 4 && card?.max === 4, `players ${card?.players} of ${card?.max}`);
    S.session.players.splice(S.session.players.indexOf(E), 1);
    S.extra.push(E.summary());
    await E.close();
    S.P = [S.A, S.B, S.C, S.D];
    await all(S.P, (p) => p.V("god", true));
  }],

  ["MPT-04", "Everyone sees everyone", async (S) => {
    // four 10 m squares on the open ground by the bell, walked at the same time
    // (the ground is asked first: a square with a wall or a tree on it would test the scenery, not the netcode)
    const corners = [];
    for (const z of [-40, -58, -76, -22]) for (const x of [-14, 4, -32, 22]) {
      if (corners.length === 4) break;
      const pts = [];
      for (let k = -1; k <= 11; k += 0.5) pts.push([x + k, z - 0.6], [x + k, z + 0.6], [x + k, z + 9.4], [x + k, z + 10.6], [x - 0.6, z + k], [x + 0.6, z + k], [x + 9.4, z + k], [x + 10.6, z + k]);
      const blocked = await S.A.page.evaluate((pts) => pts.some(([px, pz]) => window.__veyr.ground(px, pz).blocked), pts);
      if (!blocked) corners.push([x, z]);
    }
    if (corners.length < 4) throw new Error("no four clear 10 m squares near the bell");
    await all(S.P, (p, i) => p.teleport("over", corners[i][0], corners[i][1]));
    await sleep(1500);
    const log = [];
    let walking = true;
    const sampler = (async () => {
      while (walking) {
        const row = await all(S.P, (p) => p.page.evaluate(() => {
          const s = window.__veyr.state(), o = window.__veyr.online();
          return { t: Date.now(), x: s.x, z: s.z, peers: Object.fromEntries(o.peers.map((q) => [q.name, { x: q.x, z: q.z }])) };
        }).catch(() => null));
        log.push(row);
        await sleep(100);
      }
    })();
    const walks = await all(S.P, async (p, i) => {
      const [x, z] = corners[i];
      const out = [];
      for (const [dx, dz] of [[10, 0], [10, 10], [0, 10], [0, 0]]) out.push(await p.walkTo(x + dx, z + dz, { timeout: 30000 }));
      return out;
    });
    await sleep(1200);
    walking = false;
    await sampler;
    S.dump("mpt04-positions", { players: S.P.map((p) => p.name), walks, log });
    S.check("each player walks its 10 m square", walks.every((w) => w.every((l) => l.ok)), walks.map((w) => w.filter((l) => l.ok).length + "/4 sides").join(", "));
    // a remote avatar is drawn from the past (interpolation): its error is the distance to where the sender's own log
    // has it at the best-matching sender time within the last second
    const errs = [];
    let stuck = 0;
    for (let o = 0; o < 4; o++) for (let sn = 0; sn < 4; sn++) {
      if (o === sn) continue;
      const name = S.P[sn].name;
      const rows = log.filter((row) => row[o]?.peers?.[name] && row[sn]).map((row) => ({ t: row[o].t, r: row[o].peers[name], s: row[sn], st: row[sn].t }));
      for (let i = 0; i < rows.length; i++) {
        let best = Infinity;
        for (let j = i; j >= 0 && rows[i].t - rows[j].st <= 1000; j--) best = Math.min(best, dist(rows[i].r, rows[j].s));
        if (Number.isFinite(best)) errs.push(best);
      }
      // stuck: this copy of the sender stays within 5 cm for more than a second while the sender itself ends up over a metre away from where it was
      for (let i = 0, j = 0; i < rows.length; i++) {
        if (dist(rows[i].r, rows[j].r) > 0.05) { j = i; continue; }
        const held = rows[i].t - rows[j].t;
        if (held > 1000 && dist(rows[i].s, rows[j].s) > 1) stuck = Math.max(stuck, held);
      }
    }
    errs.sort((a, b) => a - b);
    const p95 = errs[Math.floor(errs.length * 0.95)] ?? NaN;
    S.check("remote position error p95 < 1.5 m", errs.length > 100 && p95 < 1.5, `p95 ${p95.toFixed(2)} m, max ${errs.at(-1)?.toFixed(2)} m over ${errs.length} samples`);
    S.check("no remote stuck > 1 s", stuck === 0, stuck ? `longest ${stuck} ms` : "none");
  }],

  ["MPT-05", "Shared enemy encounter", async (S) => {
    const key = "w3";
    await all(S.P, (p, i) => p.teleport("over", 12 + i * 1.5, 78));
    await sleep(2500);
    const nets = await all(S.P, (p) => p.net());
    const runners = nets.filter((n) => n.isRunner);
    S.check("one runner", runners.length === 1 && nets.every((n) => n.runner === runners[0].cid), `${runners.length} clients say they run the zone`);
    const pup = await all(S.P, async (p) => (await p.online()).mobs.find((m) => m.key === key)?.puppet);
    S.check("puppets on the others", pup.filter((x) => x === true).length === 3 && pup.filter((x) => x === false).length === 1, pup.join(", "));
    const hpAll = () => all(S.P, async (p) => { const m = await p.mob("over", key); return m ? (m.alive ? Math.round(m.hp) : 0) : null; });
    let worst = 0, changes = 0, slow = 0;
    const deaths = [0, 0, 0, 0], rose = [0, 0, 0, 0];
    let alive = [true, true, true, true];
    const watch = async () => {
      const ms = await all(S.P, (p) => p.mob("over", key));
      ms.forEach((m, i) => { if (!m) return; if (alive[i] && !m.alive) deaths[i]++; if (!alive[i] && m.alive) rose[i]++; alive[i] = m.alive; });
      return ms;
    };
    for (let round = 0; round < 40; round++) {
      const who = S.P[round % 4];
      const before = await hpAll();
      if (before.every((h) => h === 0)) break;
      await who.attack("wolf", { key });
      // did anything change? then every client must show the same health within 0.5 s of the first one that did
      const ch = await until(async () => { const h = await hpAll(); await watch(); return h.some((x, i) => x !== before[i]) ? h : null; }, { timeout: 2500, every: 80 });
      if (!ch.ok) continue;
      changes++;
      const t0 = Date.now();
      const eq = await until(async () => { const h = await hpAll(); await watch(); return h.every((x) => x === h[0]); }, { timeout: 3000, every: 60 });
      const ms = Date.now() - t0;
      worst = Math.max(worst, ms);
      if (!eq.ok || ms > 500) slow++;
    }
    S.check("all four attack and the foe's health changes", changes >= 4, `${changes} changes`);
    S.check("foe HP equal on all clients within 0.5 s of each change", changes > 0 && slow === 0, `${slow} of ${changes} changes took longer; slowest ${worst} ms`);
    const dead = await until(async () => (await watch()).every((m) => m && !m.alive), { timeout: 5000 });
    S.check("the foe dies once", dead.ok && deaths.every((d) => d === 1), `deaths seen per client ${deaths.join(", ")}`);
    for (let i = 0; i < 25; i++) { await watch(); await sleep(200); }
    S.check("no foe resurrects on any client", rose.every((r) => r === 0), `rises seen per client ${rose.join(", ")}`);
  }],

  ["MPT-06", "Shared boss damage and health", async (S) => {
    const id = "boe", b = BOSS[id];
    await intoArena(S.P, id);
    const on = await fightOn(S.P, id);
    S.check("the fight starts with four in the arena", on.ok, `${on.ms} ms`);
    const first = await serverBoss(S.P[0], id);
    for (const p of S.P) p.bossHits.length = 0;
    let deadEarly = 0, worstBar = 0, barChecks = 0;
    const bars = async () => {
      await sleep(600);
      const srv = await all(S.P, (p) => serverBoss(p, id));
      const loc = await all(S.P, (p) => p.V("bossState", id));
      loc.forEach((l, i) => { barChecks++; worstBar = Math.max(worstBar, Math.abs(l.hp - srv[i].hp) / srv[i].max); });
      return srv;
    };
    const t0 = Date.now();
    let nextBars = 10000, rounds = 0;
    while (Date.now() - t0 < 30000) {
      await all(S.P, (p) => p.V("strike", id, 10));
      rounds++;
      const st = await all(S.P, (p) => p.V("bossState", id));
      if (st.some((s) => s.st === "dead" || s.st === "dying" || s.hp <= 0)) deadEarly++;
      if (Date.now() - t0 > nextBars) { await bars(); nextBars += 10000; }
      await sleep(900);
    }
    await sleep(1200);
    const srv = (await bars())[0];
    const dealt = S.P.map((p) => p.bossHits.filter((h) => h.boss === id).reduce((a, h) => a + (h.dealt || 0), 0));
    const sum = dealt.reduce((a, x) => a + x, 0);
    S.check("all attack for 30 s", rounds >= 10 && dealt.every((d) => d > 0), `${rounds} rounds; dealt per client ${dealt.join(", ")}`);
    S.check("server pool = sum of the server-priced hits", first.max - sum === srv.hp, `max ${first.max} − ${sum} priced = ${first.max - sum}; server has ${srv.hp}`);
    S.check("every client's bar within 2% of the server after each heartbeat", barChecks > 0 && worstBar <= 0.02, `worst ${(worstBar * 100).toFixed(1)}% over ${barChecks} readings`);
    S.check("no client shows the boss dead while the server has it alive", srv.hp > 0 && deadEarly === 0, `${deadEarly} rounds`);
    S.check("the pool is sized for four (today's rule)", first.max === bossHp(b, 4), `${first.max}`);
  }],

  ["MPT-15", "Reconnect during a boss fight", async (S) => {
    const id = "boe", [A, B] = S.P;
    let srv = await serverBoss(B, id);
    // bring the pool to 60% with realm calls from B
    for (let i = 0; i < 150 && srv.hp > srv.max * 0.6; i++) { const r = await B.rpc("vm_boss_hit", { ...HIT, p_boss: id }); srv = { ...srv, hp: r.hp }; await sleep(265); }
    S.check("setup: boss at 60%", srv.hp <= srv.max * 0.6 && srv.hp > 0, `${srv.hp}/${srv.max}`);
    await A.V("strike", id, 10);
    await sleep(800);
    const before = await A.encounter(id);
    await A.disconnect();
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) { await B.V("strike", id, 10); await sleep(1200); }
    await A.reconnect();
    const back = await until(async () => (await A.net()).status === "connected", { timeout: 20000, every: 100 });
    const t1 = Date.now();
    const right = await until(async () => { const s = await serverBoss(B, id); const l = await A.V("bossState", id); return Math.abs(l.hp - s.hp) / s.max <= 0.02; }, { timeout: 15000, every: 150 });
    S.check("A is connected again after 15 s away", back.ok, `${back.ms} ms after the network returned`);
    S.check("A sees correct health within 2 s of return", right.ok && Date.now() - t1 <= 2000 + SLACK, `${Date.now() - t1} ms`);
    const after = await A.encounter(id);
    S.check("n_locked unchanged", before.n_locked !== null && before.n_locked === after.n_locked, "the server keeps no n_locked today (encounter().n_locked is null)");
    // eligibility: A struck before dropping; when the boss falls A must be paid
    const kill = await killByRpc(S, B, id);
    const a = await A.character();
    S.check("A's eligibility for the reward is unchanged", kill?.dead === true && a.flags.boe === true, `Boe fell: ${kill?.dead}; A paid: ${a.flags.boe === true}`);
  }],

  ["MPT-07", "Difficulty scaling 1–4", async (S) => {
    const id = "cookie", b = BOSS[id];
    await outOfArena(S.P, id);
    await sleep(2000);
    const got = [];
    for (const n of [1, 2, 3, 4]) {
      await asleep(S.P, id);
      await intoArena(S.P.slice(0, n), id);
      const woke = await until(async () => (await all(S.P, (p) => p.encounter(id))).some((e) => e?.local && !e.local.puppet && e.local.st !== "dormant"), { timeout: 30000 });
      // the runner asks the server for a fight sized to the arena as the intro starts
      const sized = await until(async () => { const s = await serverBoss(S.P[0], id); return s.max === bossHp(b, n) ? s : null; }, { timeout: 8000, every: 400 });
      const s = sized.value || (await serverBoss(S.P[0], id));
      got.push(s.max);
      S.check(`n = ${n}: max = base × ${(1 + b.scale * (n - 1)).toFixed(1)}`, woke.ok && s.max === bossHp(b, n) && s.hp === s.max, `server max ${s.max}, expected ${bossHp(b, n)}`);
      if (n === 1) {
        S.check("the solo case equals today's numbers exactly", s.max === b.hp, `${s.max} vs ${b.hp}`);
        // a second player walks in 3 s into the fight
        await sleep(3000);
        await intoArena(S.P.slice(1, 2), id);
        const raised = await until(async () => (await serverBoss(S.P[0], id)).max === bossHp(b, 2), { timeout: S.long ? 8000 : 4000, every: 500 });
        S.check("a late joiner within 20 s raises n proportionally", raised.ok, `server max ${(await serverBoss(S.P[0], id)).max}, expected ${bossHp(b, 2)}`);
      }
      await outOfArena(S.P, id);
    }
    S.check("damage to players × party.dmg[n−1], logged by the runner", false, "no party.dmg table and no runner damage log exist today");
    S.check("after 20 s n is frozen", false, "the server keeps no n_locked today; the pool is only sized when a fight resets");
    S.note(`server max at n = 1..4: ${got.join(", ")}`);
  }],

  ["MPT-10", "Shared progression and gates", async (S) => {
    const [A, B, C, D] = S.P;
    // the Green Gate's server rule needs Cookie beaten: the scene is set with realm calls (not by playing the quest)
    await asleep(S.P, "cookie");
    await intoArena([A], "cookie");
    await sleep(1500);
    const kill = await killByRpc(S, A, "cookie");
    S.note(`setup: Cookie felled by realm calls (${kill?.dead ? "dead" : "still alive"}); the gate is then asked for with vm_world_flag, as the lever does`);
    await all(S.P, (p, i) => p.teleport("over", 2 + i * 1.5, -30));
    const t0 = Date.now();
    const set = await A.V("setWorldFlag", "gate");
    const card0 = (await A.rpc("vm_profile")).worlds.find((w) => w.code === A.code);
    S.check("one player opens the Green Gate and the server sets the flag", typeof set === "boolean" && card0?.gate === true, `server gate ${card0?.gate}; the asking client's own view straight after: ${set}`);
    const open = await until(async () => (await all(S.P, (p) => p.net())).every((n) => n.flags.gate === true), { timeout: 15000, every: 150 });
    S.check("every client opens the gate within one heartbeat (5 s)", open.ok && Date.now() - t0 <= 5000 + SLACK, `${Date.now() - t0} ms`);
    const again = await B.V("setWorldFlag", "gate");
    const card = (await A.rpc("vm_profile")).worlds.find((w) => w.code === A.code);
    S.check("the flag is set on the server once (asking again changes nothing)", again === true && card?.gate === true, `server gate ${card?.gate}`);
    // a forged flag the server has not set
    const forged = "causeway";
    S.note("forge(): " + (await D.forge({ k: "flag", f: forged })));
    await sleep(2500);
    const shown = (await all([A, B, C], (p) => p.net())).map((n) => n.flags[forged] === true);
    await A.V("beat");
    const beat = await A.rpc("vm_heartbeat", { p_x: OX.over + 2, p_z: -30, p_yaw: 0, p_zone: "over", p_hp: 100, p_play: 0 });
    S.check("a forged `flag` event without the server flag changes nothing visible", !beat.flags[forged] && shown.every((x) => !x), `server has ${forged}: ${!!beat.flags[forged]}; clients showing it: ${shown.filter(Boolean).length} of 3 (SEC-13)`);
  }],

  ["MPT-08", "Different players on the same foe", async (S) => {
    const key = "w1", [A, B] = S.P;
    await all([A, B], (p, i) => p.teleport("over", 12 + i * 2, 56));
    // the other two leave the zone, so that one of these two runs it
    await all([S.C, S.D], (p, i) => p.teleport("kingdom", -140 - i * 2, 0));
    await until(async () => (await all([A, B], (p) => p.net())).some((n) => n.isRunner), { timeout: 12000 });
    await sleep(1500);
    const run = (await A.net()).isRunner ? A : (await B.net()).isRunner ? B : null;
    const other = run === A ? B : A;
    S.check("one of the two runs the zone", !!run);
    if (!run) return;
    const hp = async (p) => Math.round((await p.mob("over", key)).hp);
    const settle = async () => { await until(async () => (await hp(A)) === (await hp(B)), { timeout: 4000, every: 100 }); return hp(run); };
    const h0 = await settle();
    await other.V("teleport", (await run.mob("over", key)).x, (await run.mob("over", key)).z - 1.2, "over");
    const dealtO = await other.V("hitMob", "wolf", 3);
    await until(async () => (await hp(run)) < h0, { timeout: 4000, every: 100 });
    const h1 = await settle();
    await run.V("teleport", (await run.mob("over", key)).x, (await run.mob("over", key)).z - 1.2, "over");
    await run.V("hitMob", "wolf", 3);
    await until(async () => (await hp(run)) < h1, { timeout: 4000, every: 100 });
    const h2 = await settle();
    S.check("both blows apply", h1 < h0 && h2 < h1, `${h0} → ${h1} (the other player) → ${h2} (the runner)`);
    // only the runner applies damage: the non-runner's copy is a puppet and it sent a `hit` rather than deciding
    const pup = (await other.online()).mobs.find((m) => m.key === key)?.puppet;
    S.check("only the runner applies damage", pup === true && dealtO?.alive !== false, `the other player's foe is a puppet: ${pup}`);
    // the same event twice (a retry or a duplicate delivery)
    const ev = { k: "hit", m: key, d: 3, hv: 0, f: 0, x: 0, z: 0 };
    const m = await run.mob("over", key);
    ev.x = m.x; ev.z = m.z - 1.2;
    await other.forge(ev);
    await sleep(700);
    const h3 = await hp(run);
    await other.forge(ev);
    await other.forge(ev);
    await sleep(900);
    const h4 = await hp(run);
    S.check("no double application on a duplicate event", h3 < h2 && h4 === h3, `one event: ${h2} → ${h3}; the same event twice more: ${h3} → ${h4} (events carry no id today)`);
  }],

  ["MPT-09", "Personal rewards", async (S) => {
    const [A, B, C, D] = S.P;
    const keys = ["w4", "w5"];
    await all([A, B, C], (p, i) => p.teleport("over", 18 + i * 1.5, 83));
    await D.teleport("over", 18, 83 - 62);
    await sleep(2500);
    const before = await all(S.P, (p) => p.character());
    for (const key of keys) {
      for (let i = 0; i < 60; i++) {
        const p = [A, B, C][i % 3];
        const m = await p.mob("over", key);
        if (!m || !m.alive) break;
        await p.V("teleport", m.x, m.z - 1.2, "over");
        await p.attack("wolf", { key });
        await sleep(450);
      }
    }
    const dead = await until(async () => (await all([A, B, C], async (p) => (await all(keys, (k) => p.mob("over", k))).every((m) => m && !m.alive))).every(Boolean), { timeout: 8000 });
    S.check("three players kill a pack together", dead.ok);
    await sleep(3000);
    const after = await all(S.P, (p) => p.character());
    const xp = after.map((c, i) => (c.xp ?? 0) - (before[i].xp ?? 0));
    const loot = after.map((c, i) => c.items.reduce((a, x) => a + x.count, 0) - before[i].items.reduce((a, x) => a + x.count, 0));
    const credit = after.map((c, i) => (c.kill_counts?.wolf ?? 0) - (before[i].kill_counts?.wolf ?? 0));
    S.check("each eligible participant gets personal XP", xp.slice(0, 3).every((x) => x > 0), `XP gained A, B, C: ${xp.slice(0, 3).join(", ")} (today only the client told \`kill\` claims with vm_loot)`);
    S.check("each participant gets their own loot roll", loot.slice(0, 3).every((x) => x > 0), `items gained A, B, C: ${loot.slice(0, 3).join(", ")}`);
    S.check("a bystander 60 m away gets nothing", xp[3] === 0 && loot[3] === 0, `D: ${xp[3]} XP, ${loot[3]} items`);
    S.check("kill credit counted for each participant's quest step", credit.slice(0, 3).every((x) => x >= keys.length), `wolf kills credited A, B, C: ${credit.slice(0, 3).join(", ")} of ${keys.length}`);
  }],

  ["MPT-21", "Several players claim the same reward", async (S) => {
    const key = "w2", [A, B, C] = S.P;
    await all([A, B, C], (p, i) => p.teleport("over", -18 + i * 1.5, 60));
    const before = await all([A, B, C], (p) => p.character());
    const claim = (p) => p.rpc("vm_loot", { p_mob: key }).then((r) => ({ dup: r.dup, xp: r.xp_gained, drops: r.drops }), (e) => ({ error: e.message }));
    // all three at once, twice each
    const first = await all([A, B, C, A, B, C], claim);
    // and once more after reconnecting
    await all([A, B, C], (p) => p.disconnect({ close: true }));
    await sleep(1500);
    await all([A, B, C], (p) => p.reconnect());
    await until(async () => (await all([A, B, C], (p) => p.net())).every((n) => n.status === "connected"), { timeout: 20000 });
    const third = await all([A, B, C], claim);
    const after = await all([A, B, C], (p) => p.character());
    const xp = after.map((c, i) => (c.xp ?? 0) - (before[i].xp ?? 0));
    const paid = first.concat(third).filter((r) => r.dup === false).length;
    S.check("each eligible character is paid exactly once for that spawn", xp.every((x) => x > 0) && paid === 3, `XP gained ${xp.join(", ")}; ${paid} paying answers of 9 (vm_loot pays the first caller only; vm_mob_reward does not exist yet)`);
    S.check("the foe is consumed once", first.concat(third).every((r) => !r.error) && paid >= 1 && (await A.rpc("vm_loot", { p_mob: key })).dup === true, `${paid} paying answers`);
    S.check("responses on retries are identical to the first", [0, 1, 2].every((i) => same(first[i], first[i + 3]) && same(first[i], third[i])), JSON.stringify([first[0], first[3], third[0]]).slice(0, 220));
  }],

  ["MPT-11", "Players in different zones", async (S) => {
    const [A, B, C, D] = S.P;
    const secs = S.long ? 300 : 10;
    await A.teleport("over", 0, -30);
    await B.teleport("kingdom", -140, 0);
    await all([C, D], (p, i) => p.teleport("kennel", i * 2 - 1, 30));
    await sleep(4000);
    for (const p of S.P) p.snapIn = {};
    const log0 = S.P.map((p) => p.runnerLog.length);
    const t0 = Date.now();
    let bad = 0, samples = 0;
    while (Date.now() - t0 < secs * 1000) {
      const nets = await all(S.P, (p) => p.net());
      samples++;
      const perZone = {};
      for (const n of nets) if (n.isRunner) perZone[n.zone] = (perZone[n.zone] ?? 0) + 1;
      if (!(perZone.over === 1 && perZone.kingdom === 1 && perZone.kennel === 1)) bad++;
      // a little play in each zone
      await all(S.P, async (p) => { const s = await p.state(); await p.walkTo(s.x + (samples % 2 ? 2 : -2), s.z, { timeout: 2500 }); });
      await sleep(2000);
    }
    S.check(`play for ${secs} s in three zones${S.long ? "" : " (the specification asks for 5 min: run with --long)"}`, S.long, `${samples} samples`);
    S.check("one runner per occupied zone", bad === 0, `${bad} of ${samples} samples had a zone with no runner or two`);
    const zones = ["over", "kingdom", "kennel", "kennel"];
    const leaks = S.P.map((p, i) => Object.entries(p.snapIn).filter(([z]) => z !== zones[i]).reduce((a, [, n]) => a + n, 0));
    S.check("no snapshots leak across zones; per-zone topic traffic only", leaks.every((n) => n === 0), `snapshots of other zones delivered to A, B, C, D: ${leaks.join(", ")} (one topic per world today; MP-22)`);
    const flips = S.P.map((p, i) => p.runnerLog.length - log0[i]);
    S.note(`runner changes during the run, per client: ${flips.join(", ")}`);
  }],

  ["MPT-12", "Entering and leaving zones", async (S) => {
    const [A, B, C, D] = S.P;
    await all([C, D], (p, i) => p.teleport("over", i * 2, -30));
    await B.teleport("over", 4, -34);
    await A.teleport("hunt", -40, -16);
    const runs = await until(async () => (await A.net()).isRunner && (await A.net()).zone === "hunt", { timeout: 15000 });
    S.check("A runs the zone", runs.ok, `${runs.ms} ms`);
    const key = "hw1";
    const m = await A.mob("hunt", key);
    await A.V("teleport", m.x, m.z - 1.2, "hunt");
    await A.V("hitMob", "blackwolf", 5);
    await sleep(800);
    const mark = await A.mob("hunt", key);
    const count = (await A.V("zoneMobs", "hunt")).length;
    await B.teleport("hunt", -38, -18);
    await sleep(2500);
    const seenB = await B.mob("hunt", key);
    const t0 = Date.now();
    await A.teleport("over", 0, -30);
    const took = await until(async () => (await B.net()).isRunner, { timeout: 15000, every: 80 });
    S.check("the runner transfers to B within 2 s", took.ok && took.ms <= 2000 + SLACK, `${took.ms} ms after A left`);
    await sleep(1500);
    const nowB = await B.mob("hunt", key);
    const countB = (await B.V("zoneMobs", "hunt")).length;
    S.check("foes do not reset or duplicate", !!nowB && Math.round(nowB.hp) <= Math.round(mark.hp) && Math.round(mark.hp) < 9999 && Math.abs(Math.round(seenB.hp) - Math.round(mark.hp)) <= 1 && countB === count, `struck foe: ${Math.round(mark.hp)} with A, ${Math.round(seenB.hp)} as B's puppet, ${Math.round(nowB?.hp)} once B runs it; ${countB} foes (was ${count})`);
    const last = A.runnerLog.filter((r) => r.zone === "hunt").at(-1);
    const quiet = A.lastSnapZone !== "hunt" && last && last.on === false;
    S.check("A's old zone stops being simulated by A", quiet && (await A.net()).zone === "over", `A's last hunt snapshot stopped: ${!!quiet}`);
    await B.teleport("over", 4, -34);
  }],

  ["MPT-13", "Disconnect and reconnect", async (S) => {
    const [A, B, C, D] = S.P;
    await all(S.P, (p, i) => p.teleport("over", -6 + i * 3, -32));
    await sleep(2500);
    const saved = await B.state();
    const inv = sortItems(await B.character());
    const others = [A, C, D];
    const peer = async (p) => (await p.online()).peers.filter((x) => x.name === B.name);
    const pos0 = await all(others, async (p) => (await peer(p))[0]);
    await B.disconnect();
    const t0 = Date.now();
    await sleep(700);
    const pos1 = await all(others, async (p) => (await peer(p))[0]);
    S.check("others see B frozen", pos1.every((q, i) => q && pos0[i] && dist(q, pos0[i]) < 0.3), "B's avatar stays where it was");
    const gone = await until(async () => (await all(others, async (p) => { const q = await peer(p); return q.length === 0 || q.every((x) => !x.live || !x.visible); })).every(Boolean), { timeout: 15000, every: 100 });
    S.check("then gone within 5 s", gone.ok && Date.now() - t0 <= 5000 + SLACK, `${Date.now() - t0} ms`);
    await sleep(Math.max(0, 10000 - (Date.now() - t0)));
    await B.reconnect();
    const t1 = Date.now();
    const back = await until(async () => (await all(others, async (p) => { const q = await peer(p); return q.length === 1 && q[0].live && q[0].visible; })).every(Boolean), { timeout: 30000, every: 100 });
    const s = await B.state();
    S.check("B returns within 10 s of restore", back.ok && Date.now() - t1 <= 10000 + SLACK, `${Date.now() - t1} ms`);
    S.check("at its saved position", dist(s, saved) < 2 && s.zone === saved.zone, `${dist(s, saved).toFixed(2)} m away`);
    S.check("inventory unchanged", same(sortItems(await B.character()), inv));
    await sleep(1500);
    const dup = await all(others, async (p) => (await peer(p)).length);
    S.check("no duplicate avatar", dup.every((n) => n === 1), `copies of B on A, C, D: ${dup.join(", ")}`);
  }],

  ["MPT-14", "Runner takeover", async (S) => {
    const [A, B, C, D] = S.P;
    await D.teleport("kingdom", -140, 0);
    await all([B, C], (p, i) => p.teleport("kingdom", -140, 0));
    await A.teleport("over", 28, 126);
    await sleep(2500);
    await all([B, C], (p, i) => p.teleport("over", 30 + i * 2, 124));
    const key = "w6";
    const runs = await until(async () => (await A.net()).isRunner, { timeout: 10000 });
    S.check("A is the runner, in a fight with foes", runs.ok);
    await A.attack("wolf", { key });
    await sleep(1500);
    const lastSeen = await all([B, C], (p) => p.mob("over", key));
    const tClose = Date.now();
    await A.closeTab();
    const took = await until(async () => (await all([B, C], (p) => p.net())).some((n) => n.isRunner), { timeout: 20000, every: 80 });
    S.check("B or C runs the zone within 6 s", took.ok && took.ms <= 6000 + SLACK, `${took.ms} ms after A's tab closed`);
    S.check("B or C holds the lease", (await all([B, C], (p) => p.net())).some((n) => n.lease !== null), "there is no server lease today (net().lease is null): the runner is elected by the clients");
    const now = await all([B, C], (p) => p.mob("over", key));
    S.check("foes continue from the last snapshot (positions within 2 m, HP equal)", now.every((m, i) => m && lastSeen[i] && dist(m, lastSeen[i]) <= 2 && Math.round(m.hp) === Math.round(lastSeen[i].hp)), `${Date.now() - tClose} ms on: moved ${now.map((m, i) => (m && lastSeen[i] ? dist(m, lastSeen[i]).toFixed(1) : "?")).join(", ")} m since the last snapshot B and C saw; HP ${now.map((m) => Math.round(m?.hp)).join(", ")} was ${lastSeen.map((m) => Math.round(m?.hp)).join(", ")}`);
    await sleep(5000);
    // overlap: two clients sending snapshots of one zone for longer than today's 4 s liveness window
    const spans = [];
    for (const p of [B, C]) { let on = null; for (const r of p.runnerLog.filter((x) => x.zone === "over" && x.t >= tClose)) { if (r.on) on = r.t; else if (on) { spans.push([on, r.t]); on = null; } } if (on) spans.push([on, Date.now()]); }
    let overlap = 0;
    for (let i = 0; i < spans.length; i++) for (let j = i + 1; j < spans.length; j++) overlap = Math.max(overlap, Math.min(spans[i][1], spans[j][1]) - Math.max(spans[i][0], spans[j][0]));
    S.check("no two runners for more than one lease period", overlap <= 4000, `longest overlap ${Math.max(0, overlap)} ms (4 s liveness window today)`);
    const re = await A.reopen();
    S.note(`A reopened the tab and was back in ${re.ms} ms`);
    await A.V("god", true);
  }],

  ["MPT-20", "Spoofing damage or rewards", async (S) => {
    const id = "grave_king", [A, B, C, X] = S.P;
    const res = {};
    // SEC-03: parry spam on a boss that a parry staggers (Finlay), 20 a second for 6 s, with nothing parried
    await intoArena(S.P, "finlay");
    const fin = (await fightOn(S.P, "finlay", 45000)).value;
    let stagMs = 0, lastT = Date.now(), seenSt = new Set();
    // (a client's own events are not delivered to itself, so the forger must not be the one running the zone)
    const forger = fin === X ? C : X;
    const spam = (async () => { for (let i = 0; i < 120; i++) { await forger.forge({ k: "parry", src: "finlay", t: 2 }); await sleep(50); } })();
    const t0 = Date.now();
    while (fin && Date.now() - t0 < 8000) { const st = (await fin.V("bossState", "finlay")).st; seenSt.add(st); const now = Date.now(); if (st === "stagger") stagMs += now - lastT; lastT = now; await sleep(60); }
    await spam;
    res["SEC-03 forged `parry` on the boss ×20/s"] = [!!fin && stagMs <= 3000, fin ? `Finlay stood staggered for ${(stagMs / 1000).toFixed(1)} s of 8 s with no attack parried (one stagger lasts 2.4 s; the rule to come allows one per 8 s); states seen: ${[...seenSt].join(", ")}` : "the fight did not start: no reading", !!fin];
    await outOfArena(S.P, "finlay");
    await asleep(S.P, "finlay");
    await intoArena(S.P, id);
    const run = (await fightOn(S.P, id, 45000)).value || A;
    // SEC-09: vm_boss_hit heavy, behind, dizzy at 4 a second
    const hits = [];
    for (let i = 0; i < 8; i++) { hits.push(await X.rpc("vm_boss_hit", { ...HIT, p_behind: true, p_dizzy: true, p_boss: id }).catch((e) => ({ error: e.message }))); await sleep(255); }
    const acc = hits.filter((h) => h.dealt > 0).length;
    res["SEC-09 `vm_boss_hit` heavy + behind + dizzy at 4/s"] = [acc <= 2, `${acc} of 8 priced in 2 s, each with the behind and dizzy bonuses the caller claimed`];
    // SEC-04: forged revive, from across the arena
    const fell = await B.down();
    await sleep(1500);
    const lying = (await B.net()).dead;
    await X.forge({ k: "revive", to: (await B.net()).cid, by: "X" });
    const rose = await until(async () => !(await B.net()).dead, { timeout: 3000, every: 80 });
    res["SEC-04 forged `revive`"] = [fell.ok && lying && !rose.ok, !fell.ok || !lying ? "B could not be downed: no reading" : rose.ok ? `B, down for 1.5 s, stood up ${rose.ms} ms after the forged event` : "B stayed down", fell.ok && lying];
    if (!rose.ok) { await A.revive(B); await until(async () => !(await B.net()).dead, { timeout: 6000 }); }
    await B.V("god", true);
    await B.V("heal");
    // SEC-05: forged hurt from a client that does not run the zone (a runner's `hurt` is the real thing, so the
    // forger is whoever is not running it now; the victim is one of the others)
    const roles = await all(S.P, (p) => p.net());
    const liar = S.P.find((p, i) => !roles[i].isRunner && p !== B) ?? null;
    const victim = S.P.find((p) => p !== liar && p !== B);
    let hurtRes = [false, "every client claimed to run the zone: no reading", false];
    if (liar) {
      await victim.V("god", false);
      await victim.V("heal");
      const control = await victim.V("takeBlow", 1, "test");
      await sleep(1200);
      const hp0 = (await victim.net()).hp;
      await liar.forge({ k: "hurt", to: (await victim.net()).cid, d: 50, sx: 0, sz: 0, kn: 1, pa: 0, ub: 1, src: "" });
      await sleep(1500);
      const hp1 = (await victim.net()).hp;
      const still = !(await liar.net()).isRunner;
      await victim.V("god", true);
      await victim.V("heal");
      const valid = control.lost > 0 && still;
      hurtRes = [valid && hp1 >= hp0, valid ? `victim health ${Math.round(hp0)} → ${Math.round(hp1)} after a forged 50 from ${liar.name}, who does not run the zone` : "the victim could not be hurt at all, or the forger became the runner: no reading", valid];
    }
    res["SEC-05 forged `hurt` from a non-runner"] = hurtRes;
    // the rest out in the forest, away from the fight
    await all([A, X], (p, i) => p.teleport("over", -30 + i * 30, 128));
    await all([B, C], (p, i) => p.teleport("over", -30 + i * 2, 124));
    await until(async () => (await all([A, B, C], (p) => p.net())).some((n) => n.isRunner), { timeout: 10000 });
    await sleep(2000);
    // SEC-02: `hit` with d = 80 from 30 m away, without a swing
    const key = "w7";
    const owner = (await all([A, B, C], async (p) => ((await p.net()).isRunner ? p : null))).find(Boolean) || A;
    const m0 = await owner.mob("over", key);
    await X.forge({ k: "hit", m: key, d: 80, hv: 1, f: 0, x: m0.x, z: m0.z });
    await sleep(1500);
    const m1 = await owner.mob("over", key);
    res["SEC-02 forged `hit` with d = 80 from far away"] = [m1.alive && Math.round(m1.hp) >= Math.round(m0.hp), `foe ${Math.round(m0.hp)} → ${m1.alive ? Math.round(m1.hp) : "dead"}; X stood ${dist(await X.state(), m0).toFixed(0)} m away`];
    // SEC-07: the reward for a foe X never engaged (vm_loot stands in for vm_mob_reward, which does not exist yet)
    const xp0 = (await X.character()).xp ?? 0;
    const loot = await X.rpc("vm_loot", { p_mob: "w6" }).catch((e) => ({ error: e.message }));
    const xp1 = (await X.character()).xp ?? 0;
    res["SEC-07 reward claimed for a foe never engaged"] = [xp1 === xp0 && (!!loot.error || loot.dup === true), loot.error ? `refused: ${loot.error}` : `paid ${xp1 - xp0} XP, dup ${loot.dup}`];
    // SEC-06: a snapshot with a later `hs`, from a client that does not run the zone
    const hs = Date.now() + 3600000;
    for (let i = 0; i < 6; i++) { await X.forge({ raw: { w: { m: [] }, wz: "over", hs } }); await sleep(250); }
    const nets = await all([A, B, C], (p) => p.net());
    const xcid = (await X.net()).cid;
    const follows = nets.filter((n) => n.runner === xcid).length;
    res["SEC-06 forged snapshot with a later `hs`"] = [follows === 0 && nets.some((n) => n.isRunner), `${follows} of 3 clients now follow X as the zone's runner; a real runner remains: ${nets.some((n) => n.isRunner)}`];
    // let the zone recover: X walks out, so the others elect again
    await X.teleport("kingdom", -140, 0);
    await sleep(6000);
    S.sec = res;
    for (const [what, [ok, detail]] of Object.entries(res)) S.check(`${what}: rejected or without lasting effect`, ok, detail);
  }],

  ["MPT-16", "Join during a boss fight", async (S) => {
    const id = "finlay", b = BOSS[id], [A, B, C, D] = S.P;
    await outOfArena(S.P, id);
    await sleep(1500);
    await asleep(S.P, id);
    await intoArena([A, B], id);
    // (whoever runs the zone wakes the boss: that can be one of the two standing outside the arena)
    const on = await until(async () => (await all(S.P, (p) => p.encounter(id))).some((e) => e?.local && !e.local.puppet && e.local.st !== "dormant"), { timeout: 30000 });
    const t0 = Date.now();
    const s2 = await until(async () => { const s = await serverBoss(A, id); return s.max === bossHp(b, 2) ? s : null; }, { timeout: 4000, every: 300 });
    S.check("the fight starts with 2", on.ok && s2.ok, `server max ${s2.value?.max ?? (await serverBoss(A, id)).max}, expected ${bossHp(b, 2)}`);
    await sleep(Math.max(0, 5000 - (Date.now() - t0)));
    await C.teleport(b.zone, b.x + SPOTS[2][0], b.z + SPOTS[2][1]);
    const s3 = await until(async () => { const s = await serverBoss(A, id); return s.max === bossHp(b, 3) ? s : null; }, { timeout: S.long ? 8000 : 4000, every: 400 });
    const at3 = await serverBoss(A, id);
    S.check("C (in at 5 s) raises n to 3 with health proportional", s3.ok, `server max ${at3.max}, expected ${bossHp(b, 3)}`);
    for (const p of [A, B, C]) await p.V("strike", id, 10);
    // (the short run sends D in at 22 s: past the 20 s after which n must be frozen, without the wait to 40 s)
    const dAt = S.long ? 40 : 22;
    await sleep(Math.max(0, dAt * 1000 - (Date.now() - t0)));
    await D.teleport(b.zone, b.x + SPOTS[3][0], b.z + SPOTS[3][1]);
    await sleep(5000);
    const at4 = await serverBoss(A, id);
    S.check(`D (in at ${dAt} s) does not change n`, at4.max === at3.max && (await A.encounter(id)).n_locked === 3, `server max ${at3.max} → ${at4.max}; n_locked ${(await A.encounter(id)).n_locked} (not kept by the server today)`);
    // D stands idle in the arena to the end: by the participation rules it must not be paid
    const kill = await killByRpc(S, A, id, 400);
    const d = await D.character();
    S.check("D is eligible only by the participation rules", kill?.dead === true && d.flags.finlay !== true, `Finlay fell: ${kill?.dead}; idle D paid: ${d.flags.finlay === true} (today everyone standing in the arena is paid; SEC-17)`);
  }],

  ["MPT-19", "Interrupted revive", async (S) => {
    const id = "grave_king", [A, B] = S.P;
    await intoArena(S.P, id);
    const on = await fightOn(S.P, id, 45000);
    S.check("setup: four in a boss fight", on.ok, `${on.ms} ms`);
    S.gk = await serverBoss(A, id);
    const down = await B.down();
    S.check("B is downed", down.ok);
    await until(async () => (await A.online()).peers.find((x) => x.name === B.name)?.dead, { timeout: 6000 });
    await A.V("god", false);
    await A.V("heal");
    await A.revive(B);
    const started = await until(async () => (await A.state()).action === "gather", { timeout: 3000, every: 40 });
    // the specification's channel is 4 s with the blow at 2 s; today's is 1.1 s, so the blow lands as soon as it starts
    const blow = await A.V("takeBlow", 5, "test");
    await sleep(2500);
    const still = (await B.net()).dead;
    S.check("A starts a revive and is hit: the revive is cancelled and B is still downed", started.ok && blow.lost > 0 && still === true, `channel started: ${started.ok}; blow took ${blow.lost}; B still down: ${still}`);
    const e = await A.encounter(id);
    S.check("no charge used", e.revive !== null, "there is no revive pool today (encounter().revive is null)");
    await A.revive(B);
    const up = await until(async () => !(await B.net()).dead, { timeout: 8000, every: 80 });
    S.check("A can restart", up.ok, `B stood ${up.ms} ms after the second attempt`);
    S.revived = { ok: up.ok, net: await B.net() };
    await A.V("god", true);
  }],

  ["MPT-18", "Successful revive", async (S) => {
    const id = "grave_king", [A, B] = S.P;
    // B was downed again for this scenario
    const down = await B.down();
    await until(async () => (await A.online()).peers.find((x) => x.name === B.name)?.dead, { timeout: 6000 });
    const fails0 = A.rpcFails.length;
    const t0 = Date.now();
    await A.revive(B);
    const up = await until(async () => !(await B.net()).dead, { timeout: 10000, every: 60 });
    const n = await B.net();
    S.check("setup: B is downed", down.ok);
    S.check("A channels next to B for 4 s", down.ok && up.ok && up.ms >= 3800, `B stood ${up.ms} ms after A began (today's channel is about 1 s)`);
    S.check("the server accepts", false, `no realm call is made for a revive today (it is a \`revive\` event between clients); rpc failures during it: ${A.rpcFails.length - fails0}`);
    S.check("B stands at 25% HP", up.ok && Math.abs(n.hp / n.maxHp - 0.25) < 0.03, `${Math.round((n.hp / n.maxHp) * 100)}% (today's rule is 40%)`);
    S.check("with invulnerability", up.ok && n.iframe > 0, `i-frames left ${n.iframe?.toFixed?.(2)} s`);
    const e = await A.encounter(id);
    S.check("the pool charge is used", e.revive !== null, "there is no revive pool today");
    S.check("A's cooldown is set", false, "there is no revive cooldown today: A can revive again at once");
    await B.V("god", true);
    await B.V("heal");
  }],

  ["MPT-17", "Death during a boss fight", async (S) => {
    const id = "grave_king", [A, B, C, D] = S.P;
    await intoArena(S.P, id);
    const on = await fightOn(S.P, id, 45000);
    const fight0 = (await serverBoss(A, id)).fight;
    S.check("setup: four in the fight", on.ok, `fight ${fight0}`);
    await B.V("god", false);
    await B.down();
    const t0 = Date.now();
    // (the short run looks after 6 s, which cannot show a 20 s bleed-out either way: the check is only taken from a long run)
    await sleep(S.long ? 21000 : 6000);
    const b = await B.net(), bs = await B.state();
    S.check(`bleed-out at 20 s${S.long ? "" : " (needs the 20 s wait: run with --long)"}`, S.long && (!b.dead || bs.mode !== "dead"), `after ${Math.round((Date.now() - t0) / 1000)} s B is still lying there (mode ${bs.mode}); there is no bleed-out timer today`);
    const cont = await all(S.P, (p) => p.encounter(id));
    S.check("the fight continues", cont.some((e) => e.local && !e.local.puppet && e.local.fighting), cont.map((e) => e.local?.st).join(", "));
    await B.wake();
    await B.V("god", true);
    await B.teleport(BOSS[id].zone, BOSS[id].x + SPOTS[1][0], BOSS[id].z + SPOTS[1][1]);
    await sleep(1500);
    const hit = await B.rpc("vm_boss_hit", { ...HIT, p_boss: id }).catch((e) => ({ error: e.message }));
    const lastBlow = Date.now();
    const inArena = dist(await B.state(), { x: OX[BOSS[id].zone] + BOSS[id].x, z: BOSS[id].z }) < BOSS[id].r;
    S.check("B cannot re-enter the arena until the fight ends", !inArena || !!hit.error, `B is back in the arena: ${inArena}; its blow was ${hit.error ? "refused" : "priced at " + hit.dealt}`);
    // a full party wipe
    await all(S.P, (p) => p.V("god", false));
    await all(S.P, (p) => p.down());
    const wipedAt = Date.now();
    const reset = await until(async () => (await serverBoss(A, id)).fight === fight0 + 1, { timeout: S.long ? 25000 : 8000, every: 1000 });
    const s = await serverBoss(A, id);
    S.check("a full party wipe resets the fight with fight + 1", reset.ok && s.hp === s.max, `fight ${fight0} → ${s.fight}; pool ${s.hp}/${s.max} ${Math.round(reset.ms / 1000)} s after the wipe (the last blow was ${Math.round((wipedAt - lastBlow) / 1000)} s before it)`);
    await all(S.P, (p) => p.wake());
    await all(S.P, (p) => p.V("god", true));
  }],

  ["MPT-22", "Persistence after everyone leaves", async (S) => {
    const id = "grave_king", [A, B, C, D] = S.P;
    const wait = S.long ? 120 : 5;
    // mid-progress: a boss fight under way, everyone somewhere particular
    await intoArena([A, B], id);
    await all([C, D], (p, i) => p.teleport("over", 6 + i * 3, -36));
    await fightOn([A, B], id, 45000);
    for (let i = 0; i < 4; i++) { await A.V("strike", id, 10); await B.V("strike", id, 10); await sleep(600); }
    await sleep(1000);
    await all(S.P, (p) => p.V("beat"));
    const snap = async (p) => {
      const e = await p.rpc("vm_enter");
      return { flags: e.world.flags, boss: e.world.boss, nodes: e.world.nodes, dead: Object.keys(e.world.dead_mobs).sort(), items: sortItems(e.character), quests: e.character.quests ?? {}, at: e.member };
    };
    const before = await all([A, C], snap);
    const midFight = before[0].boss[id];
    await all(S.P, (p) => p.closeTab());
    await sleep(wait * 1000);
    const [ra, rc] = await all([A, C], (p) => p.reopen());
    const after = await all([A, C], snap);
    S.check(`all disconnect; wait ${wait} s${S.long ? "" : " (the specification asks for 2 min: run with --long)"}; two return`, S.long && !!ra.code && !!rc.code, `A back in ${ra.ms} ms, C in ${rc.ms} ms`);
    S.check("world flags are as left", same(after[0].flags, before[0].flags), Object.keys(after[0].flags).filter((k) => after[0].flags[k]).join(", "));
    const deadStay = Object.entries(before[0].boss).filter(([, v]) => v.dead).every(([k]) => after[0].boss[k].dead);
    S.check("dead bosses stay dead", deadStay, Object.entries(after[0].boss).filter(([, v]) => v.dead).map(([k]) => k).join(", "));
    const g = after[0].boss[id];
    S.check("abandoned fights reset", midFight.hp < midFight.max && g.hp === g.max && g.fight > midFight.fight, `left at ${midFight.hp}/${midFight.max} (fight ${midFight.fight}); on return ${g.hp}/${g.max} (fight ${g.fight})`);
    S.check("nodes are as left", same(after[0].nodes, before[0].nodes));
    S.check("dead-foe timers are kept", before[0].dead.length > 0 && before[0].dead.every((k) => after[0].dead.includes(k)), `${before[0].dead.length} dead before, ${after[0].dead.length} after`);
    S.check("inventories are as left", same(after[0].items, before[0].items) && same(after[1].items, before[1].items));
    const near = (i) => after[i].at.zone === before[i].at.zone && Math.hypot(after[i].at.x - before[i].at.x, after[i].at.z - before[i].at.z) < 2;
    S.check("positions are as left", near(0) && near(1), `A ${JSON.stringify([after[0].at.zone, Math.round(after[0].at.x), Math.round(after[0].at.z)])}, C ${JSON.stringify([after[1].at.zone, Math.round(after[1].at.x), Math.round(after[1].at.z)])}`);
    S.check("quests are as left", same(after[0].quests, before[0].quests) && same(after[1].quests, before[1].quests));
    S.P = [A, C];
  }],
  ["MPT-23", "Chapter II online", async (S) => {
    const [A, B] = S.P, id = "grave_king", two = [A, B];
    const quest = async (p, q) => (await p.character()).quests?.[q] ?? null;
    const content = async (p) => (await p.V("chapter"))?.content;
    const road = async (p, portal) => (await p.V("chapter", portal))?.portal;
    /** Stands at a road's mouth and uses it, as a player does; resolves once the client and the server both have the far zone. */
    const take = async (p, from, x, z, to) => {
      await p.teleport(from, x, z);
      let nextPress = 0;
      const went = await until(async () => {
        if ((await p.state()).zone === to) return true;
        if (Date.now() < nextPress) return false;
        if ((await p.state()).zone === to) return true;
        await p.V("interact");
        nextPress = Date.now() + 3000;
        return false;
      }, { timeout: 20000, every: 100 });
      if (!went.ok) return { ok: false, why: `still in ${(await p.state()).zone}; prompt: ${JSON.stringify(await p.V("prompt"))}` };
      const synced = await until(async () => {
        await p.V("beat");
        return (await p.rpc("vm_enter")).member.zone === to;
      }, { timeout: 20000, every: 300 });
      const at = (await p.rpc("vm_enter")).member.zone;
      return { ok: synced.ok && at === to, why: `client in ${to} after ${went.ms} ms; the server has ${at}` };
    };
    /** Kills n foes of a kind the way a player does: beside each, struck through the game's own hit path
     *  (when another client runs the zone the blows travel as `hit` events, which that client caps at 80 each). */
    const slay = async (p, zone, kind, n, key = null) => {
      const felled = new Set();
      for (let tries = 0; felled.size < n && tries < n * 4; tries++) {
        const me = await p.state();
        const m = (await p.V("zoneMobs", zone)).filter((x) => x.alive && !felled.has(x.key) && (key ? x.key === key : x.k === kind)).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
        if (!m) { await sleep(1500); continue; }
        for (let h = 0; h < 60; h++) {
          const now = (await p.V("zoneMobs", zone)).find((x) => x.key === m.key);
          if (!now || !now.alive) { felled.add(m.key); break; }
          // placed on the server too: a kill is only paid to someone the server has near the foe's ground
          if (h % 8 === 0) await p.teleport(zone, now.x - OX[zone], now.z - 1.2);
          await p.V("hitMob", m.k, 80);
          await sleep(180);
        }
      }
      return felled.size;
    };

    // ---- the start: both at the end of q_keep, on a realm that says it holds Chapter II
    await asleep(S.P, id).catch(() => {});
    await all(two, (p, i) => p.teleport("keep", -2 + i * 4, 120));
    await S.stack.dev("chapter", { char: A.char, world: A.world });
    await S.stack.dev("chapter", { char: B.char });
    await all(two, (p) => p.closeTab());
    await all(two, (p) => p.reopen());
    await all(two, (p) => p.V("god", true));
    const before = await all(two, async (p) => ({ items: sortItems(await p.character()), keep: await quest(p, "q_keep"), enter: await p.rpc("vm_enter") }));
    S.note(`A's inventory before Chapter II: ${before[0].items.join(", ") || "none"}`);
    S.check("characters stand at the end of q_keep in a world where Finlay has fallen", before.every((b) => b.keep?.done === true && b.enter.world.flags.finlay === true && !b.enter.character.quests.q_wasteland),
      before.map((b) => `q_keep done ${b.keep?.done}, level ${b.enter.character.level}`).join("; "));
    const caps = await all(two, content);
    S.check("the realm reports content 2 on enter and on every heartbeat, and the client holds it", before.every((b) => b.enter.content === 2) && caps.every((c) => c === 2) && (await A.rpc("vm_heartbeat", { p_x: OX.keep, p_z: 120, p_yaw: 0, p_zone: "keep", p_hp: 100, p_play: 0 })).content === 2,
      `enter ${before.map((b) => b.enter.content)}, clients ${caps}`);

    // ---- the Chapter II road
    const gate0 = await all(two, (p) => road(p, "keep_waste"));
    S.check("the Chapter II road is open to both", gate0.every((g) => g?.open === true && g.chapter === false), gate0.map((g) => JSON.stringify(g)).join("; "));
    const down = [await take(A, "keep", 0, 139.5, "waste"), await take(B, "keep", 0, 139.5, "waste")];
    S.check("both go down into the Wasteland by the road, and the server agrees", down.every((d) => d.ok), down.map((d) => d.why).join("; "));

    // ---- Brother Caldus offers The Grave King
    const offered = [];
    for (const p of two) {
      const n = await p.V("npc", "caldus");
      if (!n) { offered.push({ ok: false, why: "no Caldus in this client's Wasteland" }); continue; }
      await p.V("teleport", n.x + 1.4, n.z + 1.4, "waste");
      await p.V("beat");
      const got = await until(async () => { await p.V("interact"); await sleep(350); return !!(await quest(p, "q_wasteland")); }, { timeout: 30000, every: 300 });
      offered.push({ ok: got.ok, why: got.ok ? `taken from Caldus in ${got.ms} ms` : `not offered: ${JSON.stringify((await p.state()).mode)}` });
    }
    S.check("q_wasteland is offered by Caldus and both take it", offered.every((o) => o.ok), offered.map((o) => o.why).join("; "));

    // ---- the steps, in order, each passed by the server (A plays them; the client steps the quest itself)
    const at = async (p, s, timeout = 30000) => until(async () => ((await quest(p, "q_wasteland"))?.s ?? -1) >= s, { timeout, every: 500 });
    const s2 = await (async () => {
      const n = await A.V("npc", "caldus");
      await A.V("teleport", n.x + 1.4, n.z + 1.4, "waste");
      return until(async () => { await A.V("interact"); await sleep(350); return ((await quest(A, "q_wasteland"))?.s ?? 0) >= 2; }, { timeout: 40000, every: 300 });
    })();
    S.check("steps 1 and 2 pass: reach the Wasteland, speak to the priest", s2.ok, `step ${(await quest(A, "q_wasteland"))?.s} after ${s2.ms} ms`);
    const sk = await slay(A, "waste", "skeleton", 6);
    const s3 = await at(A, 3);
    S.check("step 3 passes: six skeletons laid to rest, counted by the server", sk === 6 && s3.ok, `${sk} killed; step ${(await quest(A, "q_wasteland"))?.s}`);
    const nc = await slay(A, "waste", "necromancer", 2);
    const s4 = await at(A, 4);
    S.check("step 4 passes: two necromancers silenced", nc === 2 && s4.ok, `${nc} killed; step ${(await quest(A, "q_wasteland"))?.s}`);
    const discarded = await S.stack.dev("discard-loot", { char: A.char, kind: "necromancer", before: before[0].items });
    S.note(`A's new necromancer healing drops: ${Object.entries(discarded.removed ?? {}).map(([def, n]) => `${def}:${n}`).join(", ") || "none"}`);
    const shut = await road(B, "waste_citadel");
    const conf = await slay(A, "waste", "grave_confessor", 1, "wgc");
    const opened = await until(async () => (await all(two, (p) => p.net())).every((n) => n.flags.citadel_gate === true), { timeout: 20000, every: 300 });
    const s5 = await at(A, 5);
    S.check("step 5 passes: the Confessor falls, the server opens the bone gate and both clients see it", shut?.open === false && conf === 1 && opened.ok && s5.ok && (await A.rpc("vm_enter")).world.flags.citadel_gate === true,
      `gate before: ${JSON.stringify(shut)}; both saw it open ${opened.ms} ms after; step ${(await quest(A, "q_wasteland"))?.s}`);
    const into = [await take(A, "waste", 0, 137, "citadel"), await take(B, "waste", 0, 137, "citadel")];
    const s6 = await at(A, 6);
    S.check("step 6 passes: both enter the Dead Citadel through the gate", into.every((d) => d.ok) && s6.ok, into.map((d) => d.why).join("; ") + `; step ${(await quest(A, "q_wasteland"))?.s}`);

    // ---- the Grave King
    const aBladesBefore = before[0].items.filter((x) => x.startsWith("wpn_grave_blade:"));
    S.note(`A's wpn_grave_blade before the Grave King: ${aBladesBefore.join(", ") || "none"}`);
    await intoArena(two, id);
    const woke = await fightOn(two, id, 60000);
    const max0 = (await serverBoss(A, id))?.max;
    let dead = false;
    for (let i = 0; i < 400 && !dead; i++) {
      await A.V("strike", id, 60); await B.V("strike", id, 60);
      await sleep(300);
      if (i % 5 === 4) dead = !!(await serverBoss(A, id))?.dead;
    }
    S.check("the Grave King wakes for two, with two fighters' health, and falls to them", woke.ok && max0 === bossHp(BOSS[id], 2) && dead, `woke ${woke.ok} (${woke.ms} ms); max ${max0}, expected ${bossHp(BOSS[id], 2)}; dead ${dead}`);
    const done = await until(async () => (await quest(A, "q_wasteland"))?.done === true, { timeout: 60000, every: 500 });
    const after = await all(two, async (p) => ({ items: sortItems(await p.character()), c: await p.character(), enter: await p.rpc("vm_enter") }));
    const count = (items, def) => items.filter((x) => x.startsWith(def + ":")).reduce((n, x) => n + Number(x.split(":")[1] ?? 0), 0);
    const drops = ["wpn_grave_blade", "wpn_soulbreaker_pick", "key_crown_shard"];
    S.check("the boss pays each fighter once: the blade, the pick and the crown shard", after.every((a, i) => drops.every((d) => count(a.items, d) - count(before[i].items, d) === 1)) && after[0].enter.world.flags.grave_king === true,
      after.map((a, i) => drops.map((d) => `${d} +${count(a.items, d) - count(before[i].items, d)}`).join(", ")).join("; "));
    const bossXp = 4200, bossCr = 1000, qXp = 3000, qCr = 800;
    const xpA = after[0].c.xp - before[0].enter.character.xp, crA = count(after[0].items, "coin_crown") - count(before[0].items, "coin_crown");
    S.check("step 7 passes and q_wasteland pays its reward once", done.ok && xpA >= bossXp + qXp && crA >= bossCr + qCr && count(after[0].items, "cons_last_rites") - count(before[0].items, "cons_last_rites") >= 3,
      `done ${done.ok} (${done.ms} ms); xp +${xpA} (boss ${bossXp} + quest ${qXp} + kills), crowns +${crA} (boss ${bossCr} + quest ${qCr} + loot), last rites (3 from the quest, more from the dead) +${count(after[0].items, "cons_last_rites") - count(before[0].items, "cons_last_rites")}`);
    const again = await A.rpc("vm_quest", { p_quest: "q_wasteland", p_op: "step" }).then(() => "accepted", (e) => String(e?.message ?? e));
    S.check("a second claim is refused", /done/i.test(again), again);
    const kept = after.map((a, i) => before[i].items.filter((x) => !x.startsWith("coin_crown:")).every((x) => count(a.items, x.split(":")[0]) >= Number(x.split(":")[1])));
    S.check("everything carried before Chapter II is still carried", kept.every(Boolean), before.map((b, i) => `${b.items.length} stacks before, ${after[i].items.length} after`).join("; "));
    const end = await until(async () => { if ((await A.state()).mode === "end") return true; await A.clearModals(); return false; }, { timeout: 30000, every: 500 });
    S.check("the Grave King ending plays for the one who finished the quest", end.ok, `mode ${(await A.state()).mode}`);
    S.note("Wasteland grave naming is covered separately in MPT-10d.");
    S.note("B took the quest and fought the king; only A's steps are followed one by one.");
  }],
  ["MPT-10d", "Two players see a grave named", async (S) => {
    const id = "g_waste_maren";
    const host = await newPlayer(S.session, "Maren");
    const guest = await newPlayer(S.session, "Osric", { code: host.code });
    const two = [host, guest];
    const grave = async (p) => (await p.V("graves")).find((g) => g.id === id);
    await all(two, (p) => p.place("waste", -28, -114));
    await all(two, (p) => p.arrive("waste", -28, -114));
    await all(two, (p) => p.V("god", true));
    const ready = await until(async () => {
      const online = await all(two, (p) => p.online());
      const runners = online.flatMap((o, i) => o?.runner ? [two[i]] : []);
      const stones = await all(two, grave);
      return runners.length === 1 && stones.every((g) => g.at && !g.laid) ? runners[0] : null;
    }, { timeout: 20000, every: 250 });
    S.check("both players see an unlaid grave and one holds the zone", ready.ok);
    if (!ready.ok) return;
    const [runner, witness] = [ready.value, two.find((p) => p !== ready.value)];
    const before = await runner.character();
    await runner.V("face", 0);
    await runner.V("interact");
    const picked = await until(async () => (await grave(runner)).carried, { timeout: 10000, every: 250 });
    S.check("a real grave interaction picks up the name for only the runner", picked.ok && !(await grave(witness)).carried);
    if (!picked.ok) return;
    const target = async () => (await runner.V("zoneMobs", "waste")).find((m) => m.key === "ws1" && m.alive);
    const foe = await target();
    S.check("the runner has a living skeleton to name", !!foe);
    if (!foe) return;
    await runner.teleport("waste", foe.x - OX.waste, foe.z - 11);
    const distant = await target();
    const caster = await runner.state();
    const ember = await runner.V("hitMob", "skeleton", 14, true);
    const burned = await target();
    S.check("Ember outside naming reach damages the foe without spending the name",
      distant && dist(distant, caster) > 6 && ember?.dealt > 0 && burned?.hp < distant.hp && (await grave(runner)).carried);
    const near = burned ?? foe;
    await runner.teleport("waste", near.x - OX.waste, near.z - 1);
    await runner.V("hitMob", "skeleton", 1);
    const shared = await until(async () => {
      await all(two, (p) => p.V("beat"));
      return (await all(two, grave)).every((g) => g.laid && !g.carried);
    }, { timeout: 12000, every: 350 });
    const views = await all(two, async (p) => (await p.V("zoneMobs", "waste")).find((m) => m.key === foe.key));
    S.check("both clients see the grave named and the same skeleton dead", shared.ok && views.every((m) => m?.alive === false));
    const after = await runner.character();
    S.check("the runner receives a single normal kill and at least the naming crowns",
      after.kills === before.kills + 1 && after.crowns >= before.crowns + 40, `kills +${after.kills - before.kills}; crowns +${after.crowns - before.crowns}`);
    const replay = await runner.rpc("vm_name_dead", {
      p_grave: id, p_mob: foe.key, p_cid: (await runner.online()).cid, p_x: foe.x, p_z: foe.z,
    });
    S.check("repeating the naming RPC pays nothing", replay.named === false && same(replay.items, after.items));

    const cid = (await runner.online()).cid;
    for (const [i, stone] of GRAVES.slice(1, -1).entries()) {
      const [key, , x, z] = MOB_SPAWNS.find(([key]) => key === `ws${i + 2}`);
      await runner.place("waste", stone.x, stone.z);
      await runner.rpc("vm_take_name", { p_grave: stone.id });
      await runner.place("waste", x, z);
      await runner.rpc("vm_name_dead", { p_grave: stone.id, p_mob: key, p_cid: cid, p_x: OX.waste + x, p_z: z });
    }
    const last = GRAVES.at(-1);
    await runner.place("waste", last.x, last.z);
    await runner.rpc("vm_take_name", { p_grave: last.id });
    await S.stack.dev("give", { char: runner.char, def: "cons_bandage", n: 3 });
    await runner.V("refresh");
    const full = await until(async () => (await runner.state()).items.includes("cons_bandage:3"), { timeout: 5000 });
    const finalFoe = (await runner.V("zoneMobs", "waste")).find((m) => m.key === "ws9" && m.alive);
    S.check("the runner carries the final name with only one free healing slot", full.ok && !!finalFoe);
    if (!full.ok || !finalFoe) return;
    await runner.teleport("waste", finalFoe.x - OX.waste, finalFoe.z - 1);
    const lastGrave = async () => (await runner.V("graves")).find((g) => g.id === last.id);
    const close = dist(finalFoe, await runner.state()) < 6 && (await runner.online()).runner && (await lastGrave()).carried;
    const struck = await runner.V("hitMob", "skeleton", 1);
    await runner.V("beat");
    const pending = await lastGrave();
    S.check("a close hit still damages the foe when the final draughts do not fit",
      close && pending.carried && !pending.laid && struck?.dealt > 0);
  }],
];
