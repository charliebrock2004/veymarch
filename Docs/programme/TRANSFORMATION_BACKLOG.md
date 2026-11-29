# Veyrmarch transformation backlog

Companion to `AAA_QUALITY_UPGRADE_PLAN.md`. Written 29 November 2026 against `eb6ca56`; revised twice the same day (multiplayer workstream; gameplay workstream G after the third audit).

**How to read a row.** Effort is in agent-days for an autonomous coding agent working with the harness (a human artist's time is listed separately where art is needed). Uncertainty: L = estimate unlikely to move more than 25%, M = could double, H = could triple or the approach may change. "Harness" means the Playwright scripts in `web/scripts` run against `vite preview`. "Device" means a real phone from the reference list in the plan §8.3; a task with a device test is not done until that test has run on hardware.

**Priority.** P0 foundations and blockers. P1 transforms the game. P2 content and polish. P3 long-term.

**Global definition of done** (applies to every task, in addition to its own acceptance):
`npx tsc --noEmit`, `npm test` and `npm run build` pass; the Phase-0 smoke test passes; no new console errors in the harness; old saves (local codex, PGlite world, online realm) load unchanged; quality tiers each checked; any new third-party code or asset recorded in `THIRD_PARTY_NOTICES.md`; `DEVELOPMENT_LOG.md` entry; PR with before/after screenshots at 390x844 and 1280x720.

## Phase 0 — Foundations

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0-01 | P0 | Rewrite the top of `README.md`, close TD-010, PROJECT_AUDIT superseded note, KNOWN_ISSUES P2-2 closed, numbers in OVERHAUL_NOTES corrected — **after** D2 is decided | D2 | Root docs | 0.5 (L) | A new reader learns in the first screen that the web build is the production game and where the plan lives | Doc review by Charlie |
| P0-02 | P0 | Record decisions D1–D7 in `Docs/programme/DECISIONS.md` with date and owner | Charlie | Docs | 0.5 (L) | Every decision has an outcome or is marked open | — |
| P0-03a | P0 | **Evidence before merging PR #1.** Pushes to `devin/**` do not trigger CI (push triggers are `main`, `claude/**`, `slice/**`); CI does run on pull-request events: PR #1's checks page lists a `ci on: pull_request` workflow run (id 45140857376, jobs "sim, server, client core, Unity compile checks" and "browser reference client") and a Vercel check, but their pass/fail status could not be read in this session and none is recorded in the repository. Note that the sim job needs .NET and has never been confirmed green. On the PR head: get a green CI run (.NET + web build + `npm test`); run every harness in `web/scripts` plus the new smoke test (P0-06) and attach the output; record the current production deployment id as the rollback point; list the 98 commits by area in the PR description | P0-06, P0-07 | CI, PR #1 | 1 (M) | PR shows a green check on its head commit; harness log and rollback id in the PR | CI |
| P0-03b | P0 | **Merge PR #1 to `main`** (fast-forward, so `main` becomes byte-identical to production `eb6ca56`), then **owner** switches Vercel's production branch to `main`. Verify the first production build from `main` serves identical asset hashes for the CSS and the same app behaviour; if anything differs, promote the recorded rollback deployment | P0-03a, D3 | Git, Vercel (owner) | 0.5 (L) | Production deployment's `githubCommitRef` = `main`, same commit; live CSS hash unchanged; smoke test against the live URL passes | Deployment check + live smoke |
| P0-03c | P0 | Branch protection on `main`: required CI checks, PR required, no force push. Feature branches deploy as Vercel previews only | P0-03b | GitHub settings (owner) | 0.25 (L) | A direct push to `main` is refused | Manual |
| P0-04 | P0 | Create `THIRD_PARTY_NOTICES.md` and `Docs/art/ASSET_REGISTER.csv` covering all 14 GLB files (KayKit, Quaternius), the fonts, three.js addons, PGlite, Supabase JS, and any generated art (provenance tool and date) | — | `web/public/models`, `web/public/art`, `package.json` | 1 (L) | Every file under `web/public` has a row with source URL, licence, version/commit, date fetched, modifications | Script `web/scripts/check-assets.mjs` fails CI if a public file lacks a row |
| P0-05 | P0 | Self-host Cinzel and Alegreya Sans (SIL OFL) under `web/public/fonts`, cache in the service worker | P0-04 | `index.html`, `sw.js`, `styles.css` | 0.5 (L) | No request to `fonts.googleapis.com`; fonts render offline | Harness with network blocked after first load |
| P0-06 | P0 | Smoke test in CI: title → new solo character → world → one swing that damages a wolf → save → reload → position and inventory restored. Uses Playwright with SwiftShader | — | `web/scripts/smoke.mjs`, `.github/workflows/ci.yml` | 2 (M) | Runs on every PR and on pushes to `main`, `devin/**`; < 10 min | CI green, deliberate break makes it red |
| P0-07 | P0 | Add `devin/**` and `feature/**` to CI push triggers | — | `ci.yml` | 0.1 (L) | CI runs on agent branches | — |
| P0-08 | P0 | Performance HUD (toggle in Settings > Developer): fps, frame-time p50/p95, draw calls, triangles, textures, geometries, JS heap where available, quality tier, thermal downgrade events; plus `__veyr.perfLog()` that records 60 s to JSON | — | `Game.ts` (perf block), `ui/` | 2 (L) | Numbers match `renderer.info`; JSON downloadable on a phone | Harness reads the JSON |
| P0-09 | P0 | Baseline measurement on real devices: 13 harness views + 5-minute Hearthfen walk + Boe fight, on each reference device, all tiers. Store in `Docs/perf/BASELINE_2026-12.md` | D6, P0-08 | — | 2 + device time (M) | Table filled with measured values, device model, browser version, temperature note | Device |
| P0-10 | P0 | Error reporting (D7): capture uncaught errors and WebGL context loss with build hash, tier, zone; no personal data; opt-out | D7 | `main.tsx`, Settings | 1 (L) | Test error appears in dashboard from a preview deploy | Manual |
| P0-11 | P0 | Save-compatibility fixture tests: commit a v-current local codex, solo PGlite dump and realm SQL fixture; tests load them on every PR | — | `web/server/fixtures`, tests | 1.5 (M) | Breaking a save field fails CI | `npm test` |
| P0-12 | P1 | Re-enable culling for skinned glTF actors. A skinned mesh's geometry bounds come from the bind pose, which is why culling was switched off. Fix: at template load, sample every clip the template uses at 12 points, compute the union of bone-transformed bounds once (verify `SkinnedMesh.computeBoundingSphere` behaviour in three r186; otherwise transform bone positions plus the largest skin radius), store it on the template, and use that fixed sphere for each instance. No per-frame recomputation | P0-08 | `engine/models.ts` | 1 (M) | Draw calls drop when actors are off-screen; zero visible popping in a scripted 360° camera sweep around every animated model during its widest clip | Harness counts before/after; popping sweep screenshots |
| P0-13 | P1 | Split the 1.2 MB `Game` chunk: lazy-load bosses, music themes and zone builders already split; move the procedural texture and music generators behind dynamic import | — | Vite config, imports | 1 (M) | `Game-*.js` < 900 kB minified; no load-time regression | Build output check in CI |
| P0-14 | P1 | Asset licence check in CI (P0-04 script) | P0-04 | CI | 0.25 (L) | — | — |

## Workstream MP — Multiplayer foundation (starts in Phase 0, runs in parallel)

Design: `Docs/design/MULTIPLAYER_AND_COOP_DIFFICULTY_DESIGN.md` (cited as "design §n"). Tests: `Docs/programme/MULTIPLAYER_TEST_SPECIFICATION.md` (MPT-*, SEC-*). This replaces the old Phase 5 tasks M-01..M-09, which are mapped at the end of this section.

**Already built, kept and extended, not rebuilt:** server-priced shared boss pool (`vm_boss_hit`), one-time boss grants and the soulbound unique index, party-size boss health (`vm_boss_reset`), zone runners and takeover (`room.ts`), remote action replay (`NetPlayer.a/at/du/ac`), interpolation buffer (`remote.ts`), door-checked zone changes, server quests, the local realm (`dev-server.mjs`), the migration test (B14).

### MP stage 1 — Verify and measure what exists

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MP-T0 | P0 | Multi-client harness: render-light test mode, `__veyr.net()` / `encounter()` / test-only `forge()`, driver library, report JSON (test spec §2.1) | P0-06 | `web/scripts/mp/*`, `Game.ts` test hooks | 4 (M) | Four contexts run in one CI job in < 15 min | Self-test scenario |
| MP-T1 | P0 | Baseline run of MPT-01…MPT-22 against **today's** code on the local realm; mark each pass or fail and file failures as issues. Record solo boss baselines (time to kill, damage, deaths) for MPT-26 | MP-T0 | — | 2 (M) | `Docs/perf/MP_BASELINE_<date>.md` with the failing list | L3 |
| MP-T2 | P0 | Supabase **test project**: create (owner, decision D9), seed, reset script with production guard, CI secrets | Owner | `web/scripts/mp/reset-test-project.mjs` | 1 + owner (L) | Reset refuses the production ref; L4 run possible | L4 smoke |
| MP-T3 | P0 | Add the 3-fighter case and the per-n damage multiplier to `rpc.test.mjs` boss tests | — | `server/rpc.test.mjs` | 0.5 (L) | Tests for n = 1, 2, 3, 4 | L1 |
| MP-T4 | P0 | CI wiring: L1 and L2 on every PR; L3 on PRs that touch multiplayer paths; nightly L3 + L4 against the test project | MP-T0, MP-T2 | `.github/workflows/*` | 1 (L) | Nightly report artefact | CI |
| MP-T5 | P0 | 60-minute four-player soak with two real phones (test spec §5) | MP release items 1–6 | — | 1 + people (M) | `Docs/perf/MP_SOAK_<date>.md` accepted by the owner | L5 |
| MP-T6 | P1 | Bot balance runs, 10 per boss per party size (test spec §6) | MP-30..34, MP-50 | `web/scripts/mp` | 1.5 (M) | Report shows the configured multipliers applied | L3 |

### MP stage 2 — Authority and security (private-world release)

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MP-01 | P0 | Receiver-side rules: `hurt`, `hz`, `kill`, `breset`, `bmax`, snapshots only from the current runner; `revive` and `flag` ignored from peers; `parry` and `hit` checked for reach and recent swing; runner recomputes hit damage from the sender's broadcast weapon (design §2.3 A3) | MP-T0 | `Game.ts` `onEvent` (or the extracted net system, T-01) | 2 (M) | SEC-02, SEC-05, SEC-13 pass | L2, L3 |
| MP-02 | P0 | Sequence numbers and event ids on bundles and events; stale and duplicate drop | MP-T0 | `room.ts`, `remote.ts` | 1.5 (L) | SEC-11 passes; MPT-04 jitter-free under reordering | L2 |
| MP-03 | P0 | Runner lease on the server (`vm_claim_runner`, lease renewal in heartbeat, snapshot accepted only from the lease holder) | MP-02 | `schema.sql`, `room.ts` | 3 (M) | SEC-06, MPT-14 pass; never two runners beyond one lease period | L1, L2, L3 |
| MP-04 | P0 | Private channels: Supabase Auth (anonymous sign-in or minted JWT) linked to device keys; RLS on `realtime.messages`; `private: true`; existing keys keep working | D8 | `supabase.ts`, `schema.sql`, Supabase settings (owner) | 4 (H) | SEC-01 passes on L4; an existing device key plays its characters unchanged | L4 |
| MP-05 | P0 | Session-bound sender ids (`vm_enter` issues the session; presence `cid` = session) | MP-03 | `room.ts`, `schema.sql` | 1 (L) | Bundles from unknown sessions dropped | L2 |
| MP-06 | P0 | `vm_heartbeat` stops persisting client HP; HP resets to max on enter | D13 | `schema.sql`, `Game.ts` | 0.5 (L) | SEC-10 passes; old clients still work | L1 |
| MP-07 | P1 | `vm_boss_hit` hardening: heavy limited by weapon recovery; `behind` from server bearing; `dizzy` only inside runner-reported windows | MP-03 | `schema.sql`, boss code | 2 (M) | SEC-09 passes; legitimate play unchanged in the boss harness | L1, L3 |
| MP-08 | P0 | Threat model sign-off: update KNOWN_ISSUES MP-2 and MP-7 with what Stage A and Stage B close and what remains for Stage C | MP-01..07 | Docs | 0.5 (L) | Owner reads and accepts | — |

### MP stage 3 — Rewards, revive, progression

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MP-11 | P0 | `vm_mob_engage` + `vm_engagements` with spawn generations | MP-03 | `schema.sql`, mobs | 2 (M) | Engagement rows written once per foe per character per spawn | L1 |
| MP-12 | P0 | `vm_mob_killed` (lease, minimum time to kill) + `vm_mob_reward` (personal XP split, personal roll, kill credit); `vm_loot` kept as a deprecated wrapper for old clients during the rollout and then removed | MP-11, D11 | `schema.sql`, `Game.ts` `claimKill` | 3 (M) | MPT-09, MPT-21, SEC-07, SEC-08 pass | L1, L3 |
| MP-13 | P0 | Boss eligibility rules (≥ 3% damage, or a revive, or 60% arena time); grants still idempotent; cross-world unique test | MP-12 | `schema.sql` | 1 (L) | SEC-14; standing still no longer pays | L1 |
| MP-14 | P0 | Downed state and server-validated revive (`vm_down`, `vm_revive_start/finish/cancel`), bleed-out, cooldowns, invulnerability, Shaken; UI ring, prompt, progress bar | D12, MP-05 | `schema.sql`, `Game.ts`, `App.tsx` | 4 (M) | MPT-17, 18, 19, SEC-04 pass; solo death unchanged (MPT-26) | L1, L3 |
| MP-15 | P1 | Party quest credit: kill and boss steps credit each eligible participant | MP-12 | `schema.sql` `vm_quest_met` | 1.5 (M) | Two partners both progress `q_keep` kills | L1, L3 |
| MP-40 | P1 | Server codex: `vm_characters.codex`, server-observed counters, rate-limited client counters, one-time `vm_codex_import` with bounds | D1 | `schema.sql`, `codex.ts`, `Game.ts` | 4 (M) | MPT-25 passes; old local codexes imported once; counters never decrease | L1, L3 |
| MP-41 | P1 | Hidden finds online via `vm_member_flag` (per character per world) | MP-40 | `schema.sql`, `Game.ts` | 2 (L) | Finds visible and paid online | L3 |
| MP-42 | P1 | Mining walls online as world state; hoard pays each participant once | MP-11 | same | 2 (M) | — | L1, L3 |
| MP-43 | P2 | Bounties online, party kills count | MP-12, MP-40 | same | 2 (M) | — | L3 |
| MP-44 | P2 | Boss rematches online in the server boss JSON | MP-13 | same | 2 (M) | — | L3 |

### MP stage 4 — Chapter II online

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MP-10a | P0 | Read-only inventory of the live database (owner runs or grants read access); commit the report without personal data | Owner | `Docs/ops/LIVE_DB_INVENTORY_<date>.md` | 0.5 + owner (L) | Schema version and content counts known | — |
| MP-10b | P0 | Live-schema fixture + migration test (design §3 step 3); `gen-seed` drift check in CI | MP-10a | `server/fixtures`, `rpc.test.mjs`, CI | 2 (M) | MPT-24 on PGlite | L1 |
| MP-10c | P0 | Content capability: `content_version` in `vm_config`, returned by enter and heartbeat; client opens chapter roads and quest offers by capability; delete `CHAPTER2_ONLINE` | MP-10b | `zones.ts`, `Game.ts`, `schema.sql` | 1 (L) | Old client + new DB works; new client + old DB keeps roads shut | L1, L3 |
| MP-10d | P0 | Naming the dead online (`vm_take_name`, `vm_name_dead`) **or** an owner decision to ship Chapter II online without it (D14) | D14, MP-03 | `schema.sql`, `Game.ts` | 3 (M) | Graves work online, or release notes say they do not | L1, L3 |
| MP-10e | P0 | Scrubbed copy of live data on the test project; apply migration; run MPT-22, MPT-23, MPT-24 with four clients | MP-T2, MP-10b..d | — | 1.5 (M) | Report filed | L4 |
| MP-10f | P0 | **Production rollout** (owner approves the window): backup, migrate, inventory diff, set `content_version`, two-phone check; rollback = set version back | MP-10e, owner | Production DB | 0.5 + owner (L) | Two friends reach the Wasteland online | L6 |

### MP stage 5 — Co-op challenge

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MP-30 | P0 | Encounter system on top of `vm_boss_reset`: `vm_encounter_join`, `n_locked`, 20 s grace with proportional health, disconnect down-scale rule, `party` config (hp, dmg, poise, adds, revives), `scale` kept for old rows | D11, MP-03 | `schema.sql`, `seed.sql`, `Game.ts` | 3 (M) | MPT-07, MPT-16 pass; MPT-26 bit-identical solo | L1, L3 |
| MP-31 | P0 | Boss damage multiplier and threat table with target switching; one multi-target and one arena-wide attack per phase at n ≥ 2, for all four bosses | MP-30 | `play/boss.ts`, `play/bosses/*` | 5 (M) | Bot runs show the patterns at n ≥ 2 and none at n = 1 | L3 |
| MP-32 | P0 | Poise and stagger immunity for bosses (one stagger per 8 s); `vm_parry` for bosses | MP-30, MP-03 | bosses, `schema.sql` | 2 (M) | SEC-03 passes; four players cannot chain-stagger | L1, L3 |
| MP-33 | P1 | Party-gated boss mechanics (design §4.4): Cookie and Boe first, then Finlay and the Grave King | MP-31 | bosses | 4 per boss (H) | Each mechanic has a tell and sound; absent solo | L3 + L6 |
| MP-34 | P1 | Adds by party size and revive pool on the boss bar | MP-30, MP-14 | bosses, `App.tsx` | 2 (M) | — | L3 |
| MP-35 | P2 | Normal pack scaling and support foes; roles from block threat, Still Hand, Ghoststep, Maker's Hands | MP-30, I-04, D1 | mobs, data | 4 (M) | — | L3 |
| MP-36 | P2 | Two-lever co-op doors (rule type in `vm_world_flag_rules`) | MP-30 | `schema.sql`, zones | 2 (L) | — | L1, L3 |
| MP-37 | P2 | The Long Night scaled by party (with E-06) | MP-30, E-06 | events | 4 (M) | — | L3 |
| MP-38 | P3 | Co-op optional boss: the Twin Wardens | MP-33 | new boss | 8 (H) | — | L3 + L6 |
| MP-39 | P1 | Party frame with Marks and revive pool; down and revive indicators | MP-14, U-06 | `App.tsx` | 2 (L) | Readable at 844x390 | Screenshot |
| MP-45 | P1 | Co-op token ("Shared Oath") and its vendor; daily cap per boss per character | MP-13 | `schema.sql`, shops | 2 (L) | Cannot exceed the cap through reconnects | L1 |
| MP-50 | P0 | Encounter log (`vm_encounters`, phase reports) and `balance-report.mjs` | MP-30, MP-14 | `schema.sql`, scripts | 2 (M) | Report produced from an L3 run | L1, L3 |
| MP-51 | P0 | Human balance sessions: at least three sessions per party size per boss reached; adjust `party` config; solo within ±5% of baseline | MP-31..34, MP-50 | Data | 3 + people (H) | Metric bands in design §9 met or the owner accepts the deviation | L6 |

### MP stage 6 — Synchronisation and scale

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MP-20 | P1 | Urgent action-start events; send-on-change bundles | MP-02 | `room.ts`, `Game.ts` | 1.5 (L) | Remote swing start lag < 120 ms on L4 (p95) | L3, L4 |
| MP-21 | P1 | Sender-time interpolation with 150 ms extrapolation clamp | MP-02 | `remote.ts` | 1.5 (M) | MPT-04 error < 1.5 m p95 at 4 players | L3, L4 |
| MP-22 | P1 | Per-zone topics for player and snapshot traffic | MP-04 | `room.ts`, `supabase.ts` | 2 (M) | MPT-11 shows no cross-zone traffic | L4 |
| MP-23 | P1 | `sync?` resync after gaps; fetch world JSON on reconnect | MP-02 | `room.ts`, `Game.ts` | 1 (L) | MPT-13, MPT-15 pass | L3, L4 |
| MP-24 | P1 | Rate controller with a per-world message cap and a project-level warning (replaces old M-08) | MP-20 | `room.ts` | 1 (L) | Project peak ≤ 80% of quota in the soak | L5 |
| MP-25 | P2 | Mark charms and Talent visuals on remote players | MP-40 | `remote.ts` | 1 (L) | — | Screenshot |
| MP-30S | P3 | **Stage C study**: authoritative room host options and costs (design §2.3 table); prototype one boss on the chosen host | D10 | — | 5 (H) | Written comparison with measured latency and monthly cost at 10 and 100 concurrent worlds | — |

### MP release gate — multiplayer is production-ready only when all of these are done

1. MP-T0, MP-T1, MP-T2, MP-T3.
2. MP-01 to MP-08 (Stage A and Stage B).
3. MP-10a to MP-10f (Chapter II online).
4. MP-11 to MP-15 (rewards, revive, quest credit).
5. MP-30, MP-31, MP-32, MP-34, MP-50, MP-51 (co-op challenge with measured balance).
6. MP-20, MP-21, MP-23, MP-24 (smooth, recoverable sync within quota).
7. Every **Gate** scenario in the test specification passes on L3 and, where listed, L4. The 60-minute soak (MP-T5) passes and its report is accepted by the owner.
8. KNOWN_ISSUES contains no open multiplayer P0 or P1.

Public matchmaking additionally requires Stage C (MP-30S, then its implementation tasks), with SEC-01..SEC-14 re-run against the host.

**Old IDs mapped:** M-01 → MP-10a..f; M-02 → MP-20/21 (remote sync already exists; only latency and ordering remain); M-03 → MP-30/34/14; M-04 → MP-01..07; M-05 → MP-39; M-06 → MP-37; M-07 → MP-38; M-08 → MP-24; M-09 → MP-T5.

## Workstream G — Gameplay foundations, campaign and endgame (third audit)

Design: `Docs/design/GAMEPLAY_EXPERIENCE_AND_CAMPAIGN_DESIGN.md` ("campaign §n"), `Docs/design/QUEST_NARRATIVE_AND_PROGRESSION_MAP.md` ("map §n"). Evidence: `GAMEPLAY_QUALITY_AUDIT.md`. Tests: `END_TO_END_PLAYTHROUGH_TEST_SPECIFICATION.md` (Tests A–F).

**Rule.** Foundations (G1, G2) come before new content (G4–G6). New content must not be built on the single-instant hit test or the shared moveset.

### G0 — Immediate fixes and test baselines (no owner input needed)

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E2E-02 | P0 | **Capture checkpoint save fixtures from today's build** before any gameplay change: solo PGlite exports and realm fixtures at each main-quest boundary (`q_bell` … `q_wasteland`), plus mid-step states | MP-T0 | `fixtures/e2e/*` | 2 (M) | Fixtures load in today's build and are committed | E2E Test B1 |
| CP-02 | P0 | Ending text: stop showing Finlay's text after the Grave King; show the boss-appropriate interim text until CP-01 lands | — | `App.tsx` `Ending` | 0.25 (L) | Correct text after each ending trigger | Harness |
| CP-06 | P1 | Rename the Hearthfen villagers Holt, Elspeth, Old Maree (`npcs.ts` v1–v3) | — | `npcs.ts` | 0.25 (L) | No duplicate NPC names across zones | Unit check over all NPC tables |
| CP-08 | P0 | Soft level gates: `q_keep` and `q_wasteland` offered below their level with a warning; server `vm_quest` start check becomes a recommendation for main quests | — | `quests.ts`, `schema.sql`, `Game.ts` objective text | 1 (L) | No "reach level N" grind prompt on the main path | L1 + E2E A |
| E2E-01 | P0 | Campaign driver: route files, combat and boss routines, checkpoints, report (E2E spec §1) | MP-T0 | `web/scripts/e2e/*` | 5 (H) | Bot completes Act I from title on today's build | Self |
| E2E-03 | P0 | Test A bot run on **today's** build to the Grave King; record bottlenecks as baseline | E2E-01 | — | 2 (M) | Baseline report filed | — |

### G1 — Combat and movement foundations

(extends Phase 2's K-, N- and A- tasks; listed here so the order is explicit)

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| K-01, N-02 | P0 | Swept hits on clip active windows (already defined) | T-02 | 8 (M) | A swing that visually misses never damages (captured frames) | Unit + harness |
| K-02 | P0 | **Revised:** six families with the movesets, timings, stamina and poise in campaign §6.2, as data in `items.ts` | K-01 | 6 (M) | Each family's chain, heavy, charged and running attacks play; family specials work (riposte, quickstep, cleave ignore-guard, slam, brace, hyper-armour) | Harness per family; human feel test |
| K-03 | P0 | Poise and stagger for player and foes (campaign §6.4; shares MP-32) | K-01 | 3 (M) | Poise values in data | Unit |
| K-09 | P1 | Equip load: roll timing by load; HUD indicator | K-02 | 1.5 (L) | Light/medium/heavy rolls differ as specified | Unit + harness |
| K-10 | P1 | Crits as poise hits; back attacks; finishers on staggered humanoids | K-03, N-03 | 3 (M) | — | Harness |
| K-11 | P2 | Bestiary mastery earns an earlier tell cue (+60 ms) | — | 1 (L) | — | Unit |
| K-12 | P2 | In-fight adaptation (packs switch to flanking; parried attacks used less) | I-02 | 2 (M) | Fair and readable in human test | Human |
| GX-01 | P1 | Movement tuning: acceleration, turn rate in attacks, slope speed, vault/drop at authored ledges (no free jump) | N-01 | 3 (M) | Campaign §6.1 numbers; vault prompts only where authored | Harness |
| GX-02 | P1 | Feedback by weapon: hit-stop, shake caps, surface impacts (F-01), haptics (U-19) | K-02 | 2 (L) | — | Human feel test |

### G2 — Enemy roles and AI

(refines I-01..I-06)

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| EN-01 | P1 | Assign roles per kind (campaign §6A) in data; add missing behaviours: croc surface tell, drowned grab, necromancer raise, ghost fade, Standard Bearer aura, Confessor chant, Kennelmaster whip, shield lines | K-03 | 8 (M) | Each region mixes ≥ 3 roles; each new behaviour has a tell |
| EN-02 | P1 | Perception (sight cone, hearing), search state, caster retreat, night variants (= I-03, I-05) | I-01 | 4 (M) | Sneaking up on a camp works; breaking line of sight works |
| EN-03 | P2 | Foe mix-ups per family (= K-08) | EN-01 | 3 (M) | ≥ 3 patterns per family |

### G3 — Bosses

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| BS-01 | P0 | **Rebuild the Grave King** to campaign §7.4: new module, arena niches, braziers, court roll-call, duel, mass call, name ward; solo and co-op | K-01, K-03, MP-30, A-05..08 (placeholder art ok) | 10 (H) | Plays nothing like Finlay; naming reduces the court; all phases have tells and subtitles | Boss harness solo and n = 2, 4; human test |
| BS-02 | P1 | Cookie upgrades (breakable blocks, attack notes, back-stitch from perch, Ember on the box cloth) | K-03 | 3 (M) | — | Boss harness |
| BS-03 | P1 | Boe upgrades (sheathe intro choice, collar weak point, Hound Bell before the fight, sleeps not dies if P3) | P3 decision | 3 (M) | — | Boss harness |
| BS-04 | P1 | Finlay upgrades (ring floor loss between phases, rite against edges, ending as P1) | P1 decision | 3 (M) | — | Boss harness |
| BS-05 | P1 | Boss presentation: intros (C-01/C-02), reward cards, world-change beats per boss | C-01 | 3 (M) | Each world change in campaign §7 visible after the kill | E2E A |

### G4 — Campaign, quests and story

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| CP-01 | P0 | `q_epilogue` and the ending sequence (campaign §8) with village changes from flags; credits; free play | BS-01, D17 | 4 (M) | Ending plays after the Grave King, solo and online | E2E A8, C5 |
| CP-03 | P1 | Main quest rewrites (map §2) with **save mapping table** for in-progress steps | E2E-02 | 5 (M) | Every fixture at every step loads and can finish | E2E B |
| CP-04 | P1 | Side quest keep/rewrite/cut (map §3) with migration (cut quests auto-complete with their old reward) | E2E-02 | 3 (M) | No in-progress quest strands | E2E B |
| CP-05 | P1 | Six authored side stories (map §3) | CP-04, RG-* | 3 each (M) | Each has a place, a person and a turn | Human |
| CP-07 | P2 | Tanic's two reveals (P4) | P4 decision | 1.5 (L) | — | E2E A |
| CP-09 | P1 | Opening flow: Begin / Play with friends; first character skips world creation; 3 taps to control; link-join (campaign §2) | U-01 | 3 (M) | ≤ 3 taps; old worlds still listed | E2E A1 |
| CP-10 | P1 | First ten minutes and first hour sequence (campaign §3, §4): cold open prompts, the sheep-pen wolf, Mara's forge lesson, the Redcap as parry teacher, prompts shown once | CP-09, K-02 | 5 (M) | Human testers use roll, block, parry, lock without reading a manual | E2E A2–A4 human |

### G5 — Regions, exploration, economy

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| RG-01 | P1 | Toy Aggro (Act I) | EN-01 | 3 (M) | Toys wake while Cookie lives; stop after |
| RG-02 | P2 | Law in Harrenvale (warn, fine, `q_oath` salute) | — | 3 (M) | Crowns sink works; never a fail state |
| RG-03 | P1 | Knee-deep water rules and **rot** status; Rot Tonic cures | — | 3 (M) | — |
| RG-04 | P1 | Naming (solo exists; online MP-10d) feeds the Grave King; **dread** fields | BS-01 | 2 (M) | — |
| EX-01 | P1 | Curated exceptional places, three per region (campaign §5); **replaces E-01..E-03's per-zone checklist** | A-20..22 | 2–4 each (M) | Each place has a hint (rumour, stone, view) and a reward with a job |
| EX-02 | P2 | Hunts replace the bounty board (nine named elites with lairs); existing bounty progress converted to crowns on first load | EN-01 | 2 each (M) | — |
| EX-03 | P2 | Rumours bought at Odo's tavern | — | 1 (L) | — |
| EC-01 | P1 | Remove Iron Pick from Holt's stock; Cookie's Pickaxe gates iron | — | 0.25 (L) | Owned picks kept |
| EC-02 | P1 | Weapons for every family at every tier from iron (map §6.1) | K-02, A-11 | 4 + art (M) | — |
| EC-03 | P1 | Reforging uniques (`vm_items.tier`), unlocked by *Maren's Name* | CP-05 | 3 (M) | Old uniques unchanged until reforged |
| EC-04 | P1 | Crown sinks (map §7.2) | EC-03, RG-02 | 2 (L) | Economy band in E2E §4 |
| EC-05 | P2 | Set bonuses that change play; Grave Iron 3-piece; Ruined Banner gets a use or is cut | — | 2 (L) | — |
| EC-06 | P1 | Disciplines (= R-01, D1) | D1 | 3 (M) | Spent points kept |

### G6 — Endgame

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| EG-01 | P2 | Warden Rematches online with variants and modifiers (= MP-44 + content) | BS-01..04 | 4 (M) | — |
| EG-02 | P2 | The Ossuary Deep (five floors) and the Wardens' Rest echoes (P5) | P5 decision, BS-* | 10 (H) | — |
| EG-03 | P2 | Mark "Sworn" rank; weapon mastery moves (R-02) | EC-06 | 4 (M) | — |
| EG-04 | P3 | The Unshriven mode; New Game Plus | EN-02 | 5 (M) | — |
| EG-05 | P2 | Levels 21–25 from endgame content only; verify with the XP model | CP-08 | 1 (L) | E2E level bands met |

### G7 — Co-op across the campaign

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| CO-01 | P1 | Personal cold open for each new online character | CP-10 | 1 (L) | — |
| CO-02 | P0 | Quest credit rules (MP design §11) | MP-15 | 2 (M) | E2E C2 |
| CO-03 | P0 | No soft locks across mixed quest stages and finished worlds | CO-02 | 2 (M) | E2E E3, F5 |
| CO-04 | P2 | Choice consequences in shared worlds | CP-05 | 1 (L) | — |
| CO-05 | P1 | Shared intros; personal skip | C-01 | 1 (L) | — |
| CO-06 | P0 | Epilogue for every participant and late arrivals | CP-01 | 1 (L) | E2E C5 |
| CO-07 | P1 | Pings and audio cues for co-op mechanics (no voice needed) | U-06 | 2 (L) | Human party test completes mechanics without voice |

### G8 — End-to-end tests and quality measurement

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| E2E-04 | P0 | Test B (returning player) on every PR that touches saves, quests, items or the SQL | E2E-02 | 2 (M) | CI |
| E2E-05 | P0 | Tests C and D on L3 nightly and L4 before release | E2E-01, MP-T2 | 3 (M) | Reports |
| E2E-06 | P0 | Tests E and F | E2E-05 | 2 (M) | Reports |
| E2E-07 | P0 | Human playtests at each milestone (E2E §5) | Owner | People | Forms filed |
| E2E-08 | P1 | Opt-in anonymous telemetry (`vm_telemetry`, 90-day retention, Settings toggle) | D17 | 2 (M) | Privacy review by owner |
| E2E-09 | P1 | Gameplay quality report per milestone (audit §9) | E2E-07 | 1 per report | Filed |

### Game-complete gate

The game can be called complete only when all of these hold:

1. The MP release gate is met.
2. G0–G4 and G7 are done.
3. EX-01 is done for every region, and EC-01..EC-04 are done.
4. EG-01 and EG-02 are done.
5. E2E Tests A–F pass, both bot and human.
6. The latest gameplay quality report shows every area inside its band, or the owner accepts each deviation in writing.

## Phase 1 — Rendering and asset foundation

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G-01 | P1 | Image-based lighting: sky dome to 64–128 px cube, `PMREMGenerator`, `scene.environment`, update on zone change and every in-game hour (amortised over frames) | P0-08 | `engine/sky.ts`, `Game.ts` lighting | 2 (M) | Characters and metal pick up sky colour; no frame spike > 5 ms at update on desktop | Harness screenshots at 4 hours; perf log |
| G-02 | P1 | World materials to `MeshStandardMaterial` with the painted noise chunk; one shared material factory; roughness per surface type | G-01 | `engine/materials.ts`, `kit.ts`, zones | 4 (M) | ≤ 10 distinct world shader programs; look matches art bible material table; Lambert count in world code → 0 | `renderer.info.programs` count; screenshot review |
| G-03 | P1 | Cascaded shadow maps via three.js `CSM` addon: 3 cascades High, 2 Medium, Low uses blob shadows under actors | G-02 | `Game.ts` sun | 3 (M) | Trees and walls shadowed to 150 m on High; Medium within budget on reference Android | Device |
| G-04 | P1 | Post on Medium: grade + half-res bloom; Low: grade only (fold grade into the output pass to avoid a full-screen pass) | P0-09 | `engine/post.ts` | 1.5 (M) | Medium within budget; Low keeps colour identity | Device |
| G-05 | P2 | Fog in-scatter tied to sun direction; light shafts gated by fog density | G-01 | fog chunk in `kit.ts` | 2 (M) | "Honey shaft" visible in Giant Forest at 9:00 | Screenshot |
| G-06 | P1 | Light probes for characters from the PMREM cube; interior fill-light plan per interior zone | G-01 | `Game.ts`, zone builders | 2 (M) | Characters never black in interiors | Screenshot of Castle, Kennels, Keep, Citadel |
| G-07 | P2 | Spike: `pmndrs/postprocessing` + N8AO vs current composer + GTAO. Adopt only if ≥ 15% faster on the reference Android at equal look | P0-09 | `engine/post.ts` | 2 (H) | Written comparison in `Docs/perf/` | Device |
| G-10 | P1 | Splat-mapped terrain: 4 layers, weight texture per zone, triplanar on slopes > 35°, macro tint | G-02, A-10 | `engine/terrain.ts`, zones | 5 (M) | Paths, dirt and rock visibly distinct; no visible tiling at 2 m and 50 m | Screenshots |
| G-11 | P1 | Shared GPU grass ring for all outdoor zones (density 0 / 0.5 / 1 by tier), wind sway, terrain-coloured | G-10 | `kit.ts`, zones | 3 (M) | Meadow in Hearthfen, Kingdom, Hunt, Mire edges, Wasteland (ash grass); budget held | Device |
| G-12 | P1 | LOD system: `THREE.LOD` or `@three.ez/instanced-mesh` LOD for trees, rocks, buildings, characters (2 levels + impostor for trees) | A-20..A-22 | `engine/`, zones | 4 (M) | Triangles in Hearthfen at Low ≤ 250 k | Harness counts |
| G-13 | P1 | Instancing and merging audit: every repeated prop instanced; static zone geometry merged per material per chunk | G-12 | zones | 3 (M) | Hearthfen Low ≤ 120 draw calls | Harness counts |
| G-14 | P2 | Horizon impostors: next region's landmark visible from each zone | A-20 | zones | 2 (M) | Screenshot shows landmark from every outdoor zone | Screenshot |
| G-15 | P2 | Weather system: state machine (clear, overcast, rain, fog, ash storm), wetness uniform on materials, rain particles near camera only, audio bed, NPCs shelter | G-02 | new `engine/weather.ts` | 5 (M) | 3 zones use it; tier-scaled; save stores state | Harness + device |
| G-16 | P2 | Interior lighting pass for Castle, Kennels, Keep, Citadel using the kit and visible light sources | A-20, G-06 | zone builders | 4 (M) | Art bible warm key + cool fill rule met; budget held | Screenshots |
| A-10 | P1 | KTX2/Basis texture pipeline: `gltf-transform` + `toktx`/basisu in `tools/assets`, `KTX2Loader` in client | P0-04 | `tools/assets`, `engine/models.ts` | 2 (M) | A test texture loads compressed on iOS Safari and Android Chrome | Device |
| A-11 | P1 | Asset import script: Blender export → `gltf-transform optimize` (meshopt, KTX2, prune, dedupe) → `web/public/models`, with size report and register row | A-10 | `tools/assets` | 2 (L) | One command; output under the per-asset budget | CI size check |
| A-20 | P1 | Modular medieval building kit (timber frame, pale stone, plaster, thatch and slate roofs, doors, windows, trim sheet) | A-11, D5 | Blender sources in `art/source`, zones | Art 15–25 days; agent 4 to integrate (H) | Hearthfen rebuilt from the kit with procedural placement kept | Screenshots, budget |
| A-21 | P1 | Rock and cliff set (6 rocks, 4 cliffs, 2 boulders) with LODs | A-11 | same | Art 5–8; agent 1 (M) | Replaces primitive rocks in all outdoor zones | Screenshots |
| A-22 | P1 | Three hero tree species + two bushes + ground plants with cards and impostors | A-11 | same | Art 6–10; agent 2 (M) | Giant Forest and Blackwood rebuilt | Screenshots, budget |

## Phase 2 — Character, animation and combat

| ID | Pri | Task | Depends | Systems / files | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | P1 | Shared humanoid skeleton spec (bone names, rest pose, sockets for hands, back, hip, head) compatible with existing KayKit clip names via retarget map | D4 | `Docs/art/`, `engine/models.ts` | 2 (M) | Spec doc + one KayKit clip retargeted to a test rig in the client | Harness |
| A-02 | P1 | Custom player base mesh (two body types), 12–18 k tris, 7–7.5 heads, 1–2 k texture | A-01, D4, D5 | `web/public/models/player_*.glb` | Art 10–20 days (commission) (H) | Matches art bible §11; replaces `adv_*` for the player | Screenshots, budget |
| A-03 | P1 | Modular equipment on the shared skeleton: head, chest, hands, legs, feet, cloak, back weapon; existing armour sets re-made | A-02 | `play/gear.ts`, `syncGear` | Art 10–15; agent 3 (H) | Every current set visible; no clipping in 10 test poses | Harness pose sheet |
| A-04 | P2 | Foe family hero meshes: goblin, wolf, undead soldier, drowned, toy | A-01 | `play/mobs.ts` | Art 15–25; agent 3 (H) | Each family has 2–3 variants | Screenshots |
| A-05..08 | P2 | Boss models: Cookie, Boe, Finlay, Grave King | A-01 | `play/bosses/*` | Art 8–12 each (H) | Bible silhouette rules met; phases visible on the body | Boss harness |
| N-01 | P1 | Locomotion blend: idle/walk/run/sprint by speed, starts, stops, 180° turn, strafe blend under target lock | A-01 | new `engine/anim/locomotion.ts`, `ModelActor` | 4 (M) | No foot sliding > 5 cm at any speed in the harness capture | Harness video frames |
| N-02 | P1 | Clip-driven attack timing. glTF has no standard animation-event field and Blender's glTF exporter does not export action pose markers, so markers live in a sidecar `clips.json` per model (`{ "1H_Melee_Attack_Chop": { "windup_end": 0.21, "active": [0.24, 0.36], "cancel_from": 0.62 } }`, seconds). A Blender script (`tools/assets/export_markers.py`) writes it from pose markers; for KayKit clips it is authored by hand once. The game reads markers through one accessor with the current hard-coded `hitAt` values as fallback | N-01, A-11 | `Game.ts` attack, `engine/models.ts`, `data/items.ts`, `tools/assets` | 4 (M) | Damage frames match blade position in captured frames; a missing marker file falls back without error | Unit test of the accessor; harness |
| N-03 | P1 | Directional hit reactions, stagger, knockdown and get-up, directional deaths for player and humanoid foes | N-01 | `ModelActor`, `mobs.ts` | 3 (M) | Hit from behind plays the back reaction | Harness |
| N-04 | P2 | Upper-body layer (drink, cast, block while moving) | N-01 | `ModelActor` | 2 (M) | Drinking while walking does not freeze the legs | Harness |
| N-05 | P2 | Foot IK on slopes for player and bosses | N-01 | `engine/anim/ik.ts` | 3 (H) | Feet on ground within 3 cm on 20° slopes | Harness |
| N-06 | P2 | Quadruped blend sets for wolves and hounds | A-04 | `mobs.ts` | 2 (M) | — | Harness |
| N-07 | P3 | Blink, look-at, jaw flap for player and named NPCs | A-02 | `ModelActor` | 2 (M) | — | Screenshot |
| K-01 | P1 | Swept hit detection: weapon capsule swept between frames during active window; per-foe hurt capsules; one hit per swing per target | N-02 | `Game.ts` `resolveSwing` → `play/combat/hit.ts` | 4 (M) | All existing combat harnesses pass; a swing that visually misses does not hit | Unit tests for sweep maths; harness |
| K-02 | P1 | Weapon movesets per family (sword, axe, mace, spear, greatsword, dagger): 3 light, heavy, charged, running attack | K-01, N-02 | `data/items.ts`, combat | 5 (M) | Each family feels different (owner playtest), stamina table documented | Harness + owner |
| K-03 | P1 | Poise and stagger for foes and player; heavy breaks poise; "Reeling" bonus tied to poise break | K-01 | `mobs.ts`, `boss*.ts` | 3 (M) | Poise values in data; tested | Unit + harness |
| K-04 | P1 | Telegraph audit: every foe attack ≥ 300 ms body wind-up + audio cue; list in `Docs/design/TELLS.md` | — | `mobs.ts`, `audio.ts` | 2 (L) | Table covers all foes | Review |
| K-05 | P2 | Guard meter and guard break; perfect parry staggers light foes | K-03 | combat | 2 (M) | — | Unit + harness |
| K-06 | P2 | Lock-on target switching and obstruction release | — | lock code | 1.5 (L) | Right stick / swipe switches | Harness |
| K-07 | P2 | Finishers on staggered or downed foes | K-03, N-03 | combat | 3 (M) | — | Harness |
| K-08 | P2 | Foe combos and mix-ups (delayed swings, feints) per family | K-04 | `mobs.ts` | 3 (M) | Wolf fight 10 differs from fight 1 (≥ 3 patterns) | Harness logs |
| C-01 | P1 | Shot system: camera keys, letterbox, hold, skip; data-driven | — | new `engine/shots.ts` | 2 (M) | Existing boss reveals ported to it | Boss harness |
| C-02 | P2 | Boss intros and phase transitions authored with C-01 for all four bosses | C-01 | `play/bosses/*` | 3 (M) | — | Boss harness |
| C-03 | P2 | Region first-entry reveals and landmark first-sight shots | C-01 | zones | 2 (L) | — | Harness |
| C-04 | P2 | Dialogue camera (over-shoulder, DoF on High) | C-01 | dialogue | 2 (M) | — | Screenshot |
| C-05 | P2 | Mark rank-up and boss reward ceremonies | C-01 | UI + camera | 1.5 (L) | — | Screenshot |
| F-01 | P1 | Surface-specific impacts (wood, stone, metal, flesh, bone, toy) with sound and particles | K-01 | `engine/fx.ts`, `audio.ts` | 2 (M) | — | Harness |
| F-02 | P1 | Dust on roll and landing, footstep puffs, prints in mud and snow (decals pooled) | — | `fx.ts` | 2 (M) | — | Screenshot |
| F-03 | P2 | Fire with flicker light on all torches and hearths (light count capped per tier) | G-06 | `fx.ts` | 1.5 (M) | — | Device |
| F-04 | P2 | Ember spell trail, impact light and scorch decal | — | `castEmber` | 1 (L) | — | Screenshot |
| F-05..08 | P2 | Boss signature effects (thread, bell, oath blade, ash) | C-02 | bosses | 4 total (M) | — | Boss harness |
| T-01..08 | P1 | Extract from `Game.ts`, one PR each, no behaviour change: **net glue first** (it carries the multiplayer work), then combat resolution, lock-on, player controller, camera, lighting, codex/marks, shops/dialogue | P0-06 | `Game.ts` → `game/systems/*` | 1–2 each (M) | Each extracted system: (a) has a typed interface and receives its dependencies explicitly, not through the `Game.ts` closure; (b) imports nothing from `ui/` or `three` unless it is a rendering system; (c) has headless Node tests for its logic; (d) no new feature code is added to `Game.ts` after its system exists. Line count is reported but is **not** an acceptance criterion | Full harness before/after each; new unit tests |

## Phase 3 — Interface

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| U-01 | P1 | Design system: tokens, type scale, motion durations, focus ring, controller navigation model, component sheet page (`?ui=sheet`) | P0-05 | 3 (M) | All screens use tokens; sheet page renders every component | Screenshot of sheet at 4 sizes |
| U-02 | P2 | Living title screen (3 parallax layers, embers) | U-01 | 1.5 (L) | ≤ 2 ms per frame on reference phone | Device |
| U-03 | P2 | Character cards with portrait render | U-01, A-02 | 2 (M) | — | Screenshot |
| U-04 | P1 | Creator with live 3D preview, body type, face presets, randomise | A-02 | 3 (M) | Choices persist into the world | Harness |
| U-05 | P2 | Loading screen with zone painting and lore line | U-01 | 0.5 (L) | — | Screenshot |
| U-06 | P1 | HUD redesign; boss bar with phase pips | U-01 | 3 (M) | No overlap at 390x844, 844x390 with notch | Harness at 4 sizes |
| U-07 | P1 | Touch layout editor, size slider, mirror; multi-touch stress test (move + look + attack + dodge) | U-01 | 3 (M) | 4 simultaneous touches handled | Playwright touch + device |
| U-08 | P1 | Bag and equipment with item cards, stat deltas, character preview | U-01 | 3 (M) | — | Harness |
| U-09 | P2 | Crafting recipe book | U-08 | 1.5 (L) | — | Harness |
| U-10 | P1 | Journal two-level navigation | U-01 | 2 (M) | Every tab reachable by pad in ≤ 3 presses | Harness with pad events |
| U-11 | P2 | Painted region map with discovery fog and pins | U-01 | 3 (M) | — | Screenshot |
| U-12 | P2 | Dialogue with portrait and choice layout | C-04 | 2 (M) | — | Screenshot |
| U-13 | P2 | Shops comparison layout | U-08 | 1 (L) | — | Screenshot |
| U-14 | P2 | Online worlds and lobby polish | U-01 | 2 (M) | Every error state has plain text | Harness with local realm |
| U-15 | P1 | Settings: tiers with preview, FPS cap, reduced motion, subtitles, text size, colour-blind tells, remap, haptics | U-01 | 3 (M) | Settings persist; remap works for keyboard and pad | Harness |
| U-16 | P2 | Death and respawn screen | U-01 | 1 (L) | — | Screenshot |
| U-17 | P2 | Reward reveal | C-05 | 1 (L) | — | Screenshot |
| U-18 | P1 | Accessibility pass (contrast ≥ 4.5:1 for text, focus order, aria labels, reduced motion) | all U | 2 (M) | axe-core scan clean on menus | Automated scan |
| U-19 | P2 | Haptics: `navigator.vibrate` on Android for hits and parries (iOS Safari does not support it; document) | U-15 | 0.5 (L) | Toggle in Settings | Device |

## Phase 4 — World and content

| ID | Pri | Task | Depends | Effort (unc.) | Acceptance |
| --- | --- | --- | --- | --- | --- |
| E-01 | — | **Replaced by EX-01** (curated places, not a per-zone checklist) | — | — | — |
| E-02 | — | **Replaced by EX-02** (Hunts) | — | — | — |
| E-03 | — | **Folded into EX-01** (puzzles only where a place needs one) | — | 1.5 each (M) | — |
| E-04 | P2 | Hearthfen NPC day schedules | I-01 | 3 (M) | Villagers sleep, work, eat |
| E-05 | P2 | Roaming merchant on the Kingsroad | E-04 | 1.5 (L) | — |
| E-06 | P2 | World events: goblin raid on the road; night of the dead in the Wasteland (party scaling via MP-30) | I-03, MP-30 | 4 (M) | Both work solo and in realms |
| E-07 | P3 | Hearthfen rebuilds as bosses fall (GAME_DIRECTION idea 14) | A-20 | 6 (H) | — |
| E-08 | P3 | Companion hound from Boe's kennel (idea 28) | A-04, I-01 | 6 (H) | — |
| I-01 | P1 | Navmesh pathing with recast-navigation-js in interiors and towns | — | 4 (M) | Foes path round obstacles in Kennels and Keep |
| I-02 | P1 | Attack tokens (≤ 2 committed attackers), circling and feints | K-04 | 2 (M) | — |
| I-03 | P2 | Perception: sight cone, hearing, search, return home | I-01 | 3 (M) | — |
| I-04 | P2 | Family roles (shield, thrower, shaman healer; wolves flank) | I-02 | 4 (M) | — |
| I-05 | P2 | Night variants and night-only foes | I-03 | 2 (L) | — |
| I-06 | P2 | Named roaming elites that remember you | I-03 | 3 (M) | — |
| R-01 | P1 | Implement D1 (evidence-gated Disciplines) with save migration that keeps spent points (= EC-06) | D1 | 3 (M) | Old saves keep every node; new nodes need evidence |
| R-02 | P2 | Weapon-family Marks unlocking one move each | K-02, R-01 | 3 (M) | — |
| R-03 | P2 | Set bonuses that change play | K-02 | 2 (M) | — |
| R-04 | P2 | Boss uniques that open new ways through old zones | E-01 | 3 (M) | — |
| R-05 | P2 | Hearthfen reputation | E-04 | 2 (M) | — |
| R-06 | P3 | Cooking and timed draughts | — | 2 (L) | — |

## Phase 5 — Multiplayer and stability

Moved forward into **Workstream MP** above. Soak and device runs for multiplayer are MP-T5 (test specification §5).

## Phase 6 — Production quality

| ID | Pri | Task | Depends | Effort | Acceptance |
| --- | --- | --- | --- | --- | --- |
| Q-01 | P0 | Release checklist (`Docs/ops/RELEASE_CHECKLIST.md`) used on every production deploy, including database migration steps and rollback | P0-03b | 0.5 | Signed off in each release PR |
| Q-02 | P1 | Device matrix run before each phase exit | P0-09 | 1 per run + device | Table updated |
| Q-03 | P1 | Visual regression: harness screenshots compared to approved set with tolerance | P0-06 | 2 | CI flags unexpected changes |
| Q-04 | P1 | Memory soak: 30 min zone-hopping, heap growth < 10% | P0-08 | 1 | — |
| Q-05 | P2 | Load-time optimisation pass (preload hints, chunk order, PGlite deferred until Single Player) | P0-13 | 2 | First playable meets budget on reference Android |
| Q-06 | P2 | Crash-free sessions ≥ 99% over 14 days from error reporting | P0-10 | — | Dashboard |
| Q-07 | P3 | Unity re-evaluation report per plan §9 | Phase 1 exit | 2 | Written recommendation with device numbers |
