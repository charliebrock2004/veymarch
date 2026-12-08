# Rebase notes — recovered character & NPC branches vs current main

Verified via `gh api` 8 Dec 2026. Main is `f595775` (commit message
"feat(graphics): asset upgrade 4b — vendor procedural-animals library (#98)",
author date 2026-12-07T20:03:32Z, pushed 2026-12-08T08:08:41Z).
PR #101 (menu-input fix, branch `muse/menu-input-fix`) is OPEN and MERGEABLE at audit
time; its checks were still running (sim/server/client core SUCCESS; browser reference
client, benchmark Low cold views, MP-T0 IN_PROGRESS). It touches `web/src/App.tsx`,
`web/src/game/Game.ts`, `web/src/ui/Online.tsx`, `web/src/ui/ZoneLoading.tsx`.
Base all new work on current main `f595775` unless PR #101 merges first — then rebase
onto the new main. Do NOT base on PR #101's branch.

Local repo at `hidden_files/repo/` is STALE (HEAD `0605a88`, PR #78 merge) — do not use
it as a base or as evidence of current main. All branch state below is from the GitHub API.

## Branch 1 — character: `claude/character-artwork-npc-mobs-player` @ `499b724`

- Head: `499b724aea6b8fbbebb2a32bff71c9b257d39ee6`, 2026-12-07T22:42:11Z.
- vs main: **ahead 4, behind 18 — DIVERGED. Yes, needs rebasing.**
- What it shipped (from its file list + `Docs/perf/character-artwork-01.md`):
  player proportion retune (bone scales + material tints only, no new geometry);
  mob coat/build variation via the procedural-animals vendor copy; Low-tier hero view
  unchanged (179 calls / 244,665 tris before and after — Low not made worse).
  This session owns the rig.
- Preview https://web-pw6rxsrvi-charlie-brock.vercel.app returned HTTP 302 at audit
  time (Vercel redirect — rendering NOT verified by this audit; a browser check is
  still needed before relying on it). Live site https://veyrmarch.vercel.app returned 200.

### Likely rebase conflicts (do not force-push; resolve by hand, report the resolution)
1. **`web/src/game/vendor/procedural-animals/` (whole tree, ~150 files).** Main merged
   the same library as PR #98 (`f595775`). The branch's copy predates that merge and
   will collide file-for-file. Resolution: keep main's vendored copy; drop the branch's
   copy unless a diff proves the branch changed a species file (check before dropping).
2. **`web/public/models/animal_deer.glb`, `animal_horse.glb`, `animal_husky.glb`,
   `animal_stag.glb`, `animal_wolf.glb`.** These are the Quaternius QAL animal GLBs.
   Main's #98 replaced them with procedural animals (standing decision). Resolution:
   drop the branch's QAL GLBs on rebase; do NOT reintroduce QAL files.
3. **`web/src/game/Game.ts`, `web/src/game/engine/kit.ts`,
   `web/src/game/engine/materials.ts`, `web/src/game/engine/terrain.ts`,
   `web/src/game/world/nature.ts`, `web/src/game/world/overworld.ts`,
   `web/vite.config.ts`.** All touched by main-side asset upgrades (#95 fire/effects,
   #97 animals, #98 vendor) and by the branch. Expect real conflicts; the branch's
   retune code (bone scales in `Game.ts`/`models.ts`) must be carried across, not lost.
4. **`Docs/art/ASSET_REGISTER.csv`, `Docs/art/ASSET_GATE_EXCEPTIONS.json`,
   `THIRD-PARTY-NOTICES.md`, `web/scripts/check-assets.mjs`.** Register/notices were
   edited on both sides (main added procedural-animals + fire/effects entries).
   Resolution: merge entries, keep main's procedural-animals attribution.
5. **`web/public/models/over_nature_*` + `web/public/textures/shared_nature_*`.**
   Main-side asset upgrades changed the same nature set. Take main's versions unless
   the branch's versions are provably newer.
6. **Behind-18 includes save-snapshot (#83, `8c6a8cb`), smelting (`b8ee7d6`,
   `aa95ff4`, `857ddec`), homestead build-panel, music-test scoping, map test.**
   None of these touch the branch's art files directly, but `Game.ts` and `remote.ts`
   (branch touches `remote.ts` and `play/mobs.ts`, `play/steed.ts`) sit near them —
   rebase, run the full suite, and re-verify the retune in the browser.
7. **PR #101 (unmerged) also touches `Game.ts`.** If it merges before the rebase,
   expect an additional `Game.ts` conflict (menu-input M1/M3/M5 changes vs retune).

### Recommendation
Rebase the character branch onto current main FIRST (it owns the rig and the other
branch's NPC bodies depend on the rig). Do it as its own step with a green suite +
browser preview before the NPC branch is touched. Never force-push: if the rebase
cannot be clean, report the conflict list and stop.

## Branch 2 — NPC: `claude/npc-artwork-villagers-crowds` @ `a585148`

- Head: `a585148bf7ad8f2e50d9390ddb59126b93b0e4ab`, 2026-12-07T22:42:00Z.
- vs main: **ahead 4, behind 18 — DIVERGED. Yes, needs rebasing.**
- What it shipped (from its file list): crowd bodies — `shared_npc_druid_a`,
  `shared_npc_engineer_a`, `shared_npc_ranger_a` + `shared_npc_anim_general/move`
  + 12 KTX2 atlases, `web/scripts/build-npc-bodies.mjs`, `npc-counts.mjs`,
  `npc-shots.mjs`, `engine/crowd.ts`, `engine/npcdress.ts`, `play/crowd.ts`,
  `play/npcplan.ts` (+ tests `crowd.test.ts`, `npcplan.test.ts`), `play/npcs.ts`.
- Preview https://web-ib60b5o4n-charlie-brock.vercel.app returned HTTP 302 at audit
  time (rendering NOT verified; browser check still needed).

### Likely rebase conflicts
1. **Shared files with the character branch AND main:** `Game.ts`, `engine/kit.ts`,
   `engine/materials.ts`, `engine/nature-materials.ts`, `engine/terrain.ts`,
   `world/nature.ts`, `world/overworld.ts`, `scripts/check-assets.mjs`,
   `Docs/art/ASSET_REGISTER.csv`, `THIRD-PARTY-NOTICES.md`,
   `over_nature_*` models, `shared_nature_*` textures. The two recovered branches
   touch the same engine files — **they conflict with each other as well as with main.**
   Sequence matters: rebase character first, then rebase NPC onto the rebased
   character branch (or onto main + resolve against the character branch's merged
   result). Do not rebase both onto main independently and merge both blindly.
2. **`web/package.json`** (NPC branch only) — check what it changed before keeping it.
3. **`play/npcs.ts`** — also touched by open PR #92 (realistic human base / rig).
   If #92 merges first, NPC rebase must take #92's rig into account.
4. Same behind-18 main changes as the character branch (#98, #95, #97, #83, smelting).
   The crowd system's `Game.ts` integration is the highest-risk merge point.

### Recommendation
Rebase AFTER the character branch, onto whichever main results from that (character
merged, or character rebased but unmerged — in the latter case, rebase NPC onto the
character branch, not plain main, and say so in the PR). Verify crowd counts and the
KTX2 atlases load in the browser preview (PR #96 lesson: KTX2-embedded GLBs need the
Basis decoder at runtime even when the atlas flag is off).

## Other open PRs that touch this work (do not duplicate, do not merge here)
- **PR #92** (codex/graphics-batch8) — OPEN, MERGEABLE. Realistic human base, rig and
  locomotion. Files: `THIRD-PARTY-NOTICES.md`, `Game.ts`, `engine/procedural-locomotion.ts`,
  `engine/rig.ts`, `play/npcs.ts`. Directly overlaps the character prompt's gap and the
  NPC branch's `npcs.ts`. The character session must build on it or wait for it, never
  duplicate it.
- **PR #89** (codex/graphics-batch5-mobs) — OPEN, MERGEABLE. Mobs variant polish on the
  existing rig. The mobs session must check it first; if its variants cover a Gobkit
  primary, use them instead of re-doing the work.
- **PR #81** (game-artwork-improvements) — OPEN, **CONFLICTING**. `engine/textures.ts`
  is off-limits until it merges. Do not touch it, do not resolve its conflicts here.
- **PR #84** (wildlife-01) — OPEN, CONFLICTING. Wildlife is out of this handover's scope.
- **PR #76** (combat CB-00) — OPEN, MERGEABLE. Combat/AI is off-limits for this handover.
- **PR #100** (audio-01) — OPEN. Audio is off-limits.

## What could NOT be verified in this audit
- Preview rendering: both Vercel previews returned HTTP 302 (redirect) to a plain
  fetch; no browser run was done, so neither preview's actual rendering is verified.
- Whether the character branch's procedural-animals copy differs from main's #98 copy:
  needs a diff after fetching both trees — not done here.
- PR #101's checks were still IN_PROGRESS at audit time; its merge state may have
  changed since.
