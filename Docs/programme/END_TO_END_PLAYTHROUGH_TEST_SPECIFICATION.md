# End-to-end playthrough test specification

Written 29 November 2026. Tests the whole game as a player experiences it, from the title screen to the epilogue and the endgame, solo and in co-op. System-level multiplayer tests stay in `MULTIPLAYER_TEST_SPECIFICATION.md`; this document reuses its harness (MP-T0) and environments (L3 local realm, L4 Supabase test project).

**Two kinds of evidence, never mixed.**

| Kind | What it proves | What it cannot prove |
| --- | --- | --- |
| **Bot playthrough** (Playwright driver with scripted routes and combat) | The campaign can be completed; flags, quests, rewards and saves are correct; no soft locks; timings of the systems | Fun, clarity, difficulty, pacing for a human |
| **Human playthrough** (scripted sessions, observed, with a report form) | Clarity, fun, difficulty, confusion, repetition, bottlenecks | Exhaustive correctness |

A milestone is complete only when both kinds pass. Bot numbers are never presented as player statistics.

## 1. Infrastructure

1. **Campaign driver** (`web/scripts/e2e/`) on top of the MP driver:
   - route files per act (waypoints, interacts, quest steps);
   - a combat routine that locks, rolls on tells and attacks in windows;
   - boss routines per boss;
   - checkpoints after each main quest step.
2. **Checkpoint saves.** A test-only export of the single-player world at each main-quest boundary (`fixtures/e2e/act-*.json`), so later acts can be tested without replaying earlier ones. Realm fixtures likewise for co-op.
3. **Time compression.** Test builds may speed the day clock and node regrowth (never in production builds).
4. **Render-light mode** for multi-client runs (MP-T0).
5. **Report** `e2e-report.json` per run, with per-step:
   - time;
   - deaths;
   - damage taken;
   - XP and level;
   - crowns, items gained and spent;
   - Marks;
   - flags set;
   - errors;
   - the screenshot at each checkpoint.

## 2. Golden paths

### Test A — New solo player (bot + human)

| # | Section | Steps | Must hold (bot) | Human checks |
| --- | --- | --- | --- | --- |
| A1 | First launch | Title → Begin → name → Begin | ≤ 3 taps; control within 90 s on the reference Android (device), any time headless | Did they understand what to press? Time to first movement |
| A2 | Cold open | Fight, roll, fall | Prompts appear once each; the loss is scripted, never a death count | Did they feel danger? Did they think they failed? |
| A3 | First 10 minutes | `q_bell`: Tanic, gather, craft, sheep-pen wolf, Tanic | Quest done ≤ 10 min (bot ≤ 6); level 2; bandages | Did they know what to do next at every moment? |
| A4 | First hour | Mara's forge, goblin camp, Redcap (parry), castle, Cookie | Each new system introduced once; Cookie beaten; `cookie`, `gate` set; reward card; village changes | Parry understood? Was Cookie fun? Moments of confusion |
| A5 | Act II | Harrenvale, Law, `q_oath`, `q_collar`, Kennels, Boe | Flags `kennel_gate`, `boe`; Hound Bell before the fight; family choice possible at the smithy | Did the Kingdom feel different from the forest? |
| A6 | Act III | `q_causeway` bell defence, rot, Keep route, Finlay | `causeway`, `armoury`, `crypt`, `finlay`; Black Knight set; stair opens | Finlay readable? Rite understood without voice? |
| A7 | Act IV | Caldus, naming, towers, Confessor, Citadel, Grave King | `citadel_gate`, `grave_king`; court size reduced by names laid | Did the King feel different from Finlay? |
| A8 | Ending | `q_epilogue` | Village changes match flags; credits; free play resumes; record correct | Did the ending land? |
| A9 | Post-game | One Rematch, one Hunt, the Ossuary Deep's first floor | Each starts and rewards once | Do they want to keep playing? |
| A10 | Full-run invariants | — | No soft lock; no unreachable quest; no lost item; level within the target band at each act; crowns within the band (§4) | — |

### Test B — Returning player (bot)

| # | Steps | Must hold |
| --- | --- | --- |
| B1 | Load each Act checkpoint fixture made with **today's** build (pre-change saves, captured now and kept) | Loads; character, items, quests, flags, Codex intact |
| B2 | Resume, complete the next quest step, receive the reward | Reward granted once |
| B3 | Close the tab mid-fight; reopen | Position at the last save; nothing duplicated; boss state correct |
| B4 | Save to file, load on a fresh browser profile | Identical progression |
| B5 | Same character online on a second device (after MP-40) | Marks and Disciplines identical |

### Test C — Two-player co-op campaign (bot on L3 and L4; human on phones)

| # | Steps | Must hold |
| --- | --- | --- |
| C1 | A creates a world, B joins by link | Both in Hearthfen; both get their own cold open |
| C2 | Play Acts I–IV together, both on the main quest | Each player's quest steps advance from party kills (MP-15); every boss scales to n = 2 (MP-30); both receive boss rewards once; world flags shared |
| C3 | One player does a side story alone while the other explores another zone | Two runners; no cross-zone interference |
| C4 | One player is downed in each boss fight and revived once | Revive rules (MP design §6) |
| C5 | Epilogue | Both see the ending; both get the epilogue reward |

### Test D — Four-player co-op campaign

As C, with four players, plus:

| # | Steps | Must hold |
| --- | --- | --- |
| D1 | Scaled bosses | n = 4 multipliers; co-op mechanics appear |
| D2 | A full party wipe at Finlay | Fight resets with `fight + 1`; nobody loses items; party returns to the arena gate |
| D3 | One player disconnects in the Grave King fight and returns | Eligibility and scaling unchanged; health shown correctly within 2 s |
| D4 | A fifth friend tries to join | Refused clearly |
| D5 | After the campaign, all leave and two return a day later (clock advanced in test) | World intact; epilogue state intact |

### Test E — Mixed progression

| # | Steps | Must hold |
| --- | --- | --- |
| E1 | A level-20 character who has finished the campaign in world X invites a new level-1 character into world Y (fresh) | World Y's progression is its own; the veteran can help; the new player's quests advance from their own participation |
| E2 | The veteran fights Cookie again in world Y | Boss reward: uniques not duplicated (soulbound); XP and crowns per the rules; scaling by party size only, not by gear |
| E3 | The new player joins the veteran's finished world X | Gates open (world flags) but the new player's quests start at `q_bell`; offers and objectives make sense; no soft lock (e.g. `q_cookie` with Cookie already dead completes on reaching the arena) |
| E4 | Difficulty fairness | The new player is not one-shot by n = 2 scaled foes in Act I (damage multiplier 1.10 on a level-1 health pool); time to kill acceptable |

### Test F — Failure and recovery

| # | Steps | Must hold |
| --- | --- | --- |
| F1 | Die in each act (solo) | Wake rules; no item loss in Adventure |
| F2 | Wipe a boss twice in co-op | Reset each time; no reward |
| F3 | Network loss during: a craft, a shop purchase, a quest hand-in, a boss kill | Each completes exactly once or not at all; UI tells the player |
| F4 | Database RPC failure (local realm fault injection: 10% of calls fail) | Retries idempotent; no duplicates; plain messages |
| F5 | A quest condition becomes impossible (e.g. the Kennelmaster already dead in the world before the quest step) | Step completes, never blocks |
| F6 | Leave the world in the middle of an interior; return | Placed at the zone's door |
| F7 | Browser storage cleared (solo) | Clear warning; save-to-file restores |

## 3. Recording template (per run)

Each human playthrough uses this form. Each bot run fills the measurable fields.

| Field | Content |
| --- | --- |
| Build, date, device, browser | — |
| Tester profile | New to Veyrmarch / returning / co-op group size |
| Per step | Actions taken; objective understood (Y/N); time; deaths; difficulty (1–5); fun (1–5); confusion notes; repetition notes |
| Rewards | What was gained; was it worth it (1–5) |
| Bottlenecks | Where they stalled and why |
| Bugs | Description, steps, severity |
| Quote | One sentence in the tester's words |

## 4. Acceptance bands (starting targets, to be revised from the first human sessions)

| Measure | Band |
| --- | --- |
| Taps to first control | ≤ 3 |
| Main path completion (human, first time) | 6–8 h |
| Level at each act end (main path + stories) | I: 5–6 · II: 10–12 · III: 14–16 · IV: 19–21 |
| Crowns unspent at epilogue | ≤ 3,000 |
| Boss attempts (human, first time) | Cookie 1–3 · Boe 2–4 · Finlay 3–6 · Grave King 3–6 |
| Soft locks | 0 |
| Lost or duplicated items | 0 |
| Human "did not know what to do next" moments per act | ≤ 2 |

## 5. Milestones that require human playtests

| Milestone | Who | Sessions |
| --- | --- | --- |
| After the new opening (A1–A4) | 3 new players + Charlie | 1 each |
| After the combat rebuild (K-01..K-04) | 3 players | Act I + Cookie twice |
| After each boss rebuild or co-op mechanic | 2 solo + 1 party of 3–4 | 1 each |
| After the ending and epilogue | 2 players who finished the campaign | 1 |
| Before calling the game complete | 2 solo full runs + 1 two-player + 1 four-player full run | Full |
