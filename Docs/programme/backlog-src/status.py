# Verified implementation status, kept apart from the task cards. A task not listed is "open".
#   done     every acceptance criterion on the card is met and checked
#   partial  code exists; the note says what is still missing against the card
# Each entry: (state, where it lives, what was verified / what is missing)
STATUS = {
 'P0-02': ('done', 'PR #2', '`DECISIONS.md` D1–D21 all open; `check-decisions.mjs` runs in CI'),
 'P0-07': ('done', 'PR #2', 'CI ran on the `feature/` push'),
 'P0-04': ('done', 'PR #2', 'Register, notices and the CI check: 31 of 31 files; an unregistered file exits 1; every lockfile package states an accepted licence. Painted key art is still "provenance: ask owner" (gate item 12)'),
 'P0-05': ('done', 'PR #2', 'Smoke asserts no Google Fonts request and that a reload with the network off draws in Cinzel and Alegreya Sans. Deviation: the files come from `@fontsource` through the bundle (`/assets/`), not `web/public/fonts`'),
 'P0-06': ('done', 'PR #2', 'Runs in CI. Renaming the `x` key that `vm_enter` returns makes it exit 1 on "position restored after reload"; restored, it exits 0'),
 'CP-06': ('done', 'PR #2', 'Hearthfen villagers renamed Harl, Edda, Old Mabry; `npcs.test.ts` fails on the old names'),
 'CP-02': ('done', 'PR #2', '`endings.mjs` reaches both screens through `__veyr.ending()` at 844×390 and 1280×720 and runs in CI; screenshots are in the CI artefact'),
 'T-00': ('partial', 'PR #2', '`rng.ts`, `?seed=N`, `__veyr.combatLog()`, unit test; every remaining `Math.random` is visual or ambient and listed in `rng.ts`. Missing: two identical seeded `qa.mjs` logs (`qa.mjs` times out under SwiftShader, and frame time varies until `?freeze=1` from BENCH-01)'),
 'BENCH-01': ('partial', 'PR #2', 'V4-shape harness: ten views, one tier and viewport per run, whole-frame counts. Missing: `--run` modes, twelve views in `views.json`, `?bench=1`/`?freeze=1`, per-pass counts, the validation scene, the filed baseline'),
 'P0-08': ('partial', 'PR #2', 'Overlay, percentiles, `perfLog(60)` download; counts match `renderer.info`. Missing: counts by pass (needs BENCH-01 per-pass counters) and the percentile unit test'),
 'E2E-02': ('partial', 'PR #2', '38 realm checkpoints (new character, every main-quest step, after each boss, all uniques) and a full codex JSON, each continuing to its next step; one single-player file written by the game\'s own "Save to file" (`solo-export.mjs`, 5 MB), opened by the fixtures test. Missing: single-player files at the later checkpoints, which need the campaign bot (E2E-01) to play there'),
 'P0-11': ('done', 'PR #2', '`fixtures.test.mjs` in `npm test`; renaming the `quests` column fails 2 of 3 tests; v1 fixtures are covered by `rpc.test.mjs` B14'),
 'EC-00': ('done', 'PR #3', '`campaign.mjs --reference` equals `RESULTS_2026-11-29.md` byte for byte (test in `npm test`; `--before eb6ca56` shows no change); CI printed the before/after tables on PR #3. Adds caches, walls and bounties to crowns; `--corrected` applies two confirmed faults of the reference model, default output unchanged'),
}
