# Artwork handover assets — character / NPC / mobs

This branch exists so the Claude Code sessions implementing the Veyrmarch
artwork handover can actually reach the files. Their cloud containers cannot
see the local workspace at `~/workspace/goals/veyrmarch-game-keep-improving-it/`,
so the package manifest, gap/rebase notes and the source GLBs are committed
here instead.

**This branch is NOT merged to main.** It is a file-delivery branch only.
The implementation sessions copy what they need from here into
`web/public/models/` (per the asset gate) on their own feature branches.

## What's here

- `package-manifest.json` — the handover package manifest (character, NPC,
  mobs): every implementation pick with path, tri count, licence and source.
- `gaps.md` — everything missing per category, and whether it is a genuine
  gap or a licence-blocked asset.
- `rebase-notes.md` — rebase notes for the two recovered branches.
- `npc/` — the 5 NPC primary picks (Gobkit, CC0-1.0):
  gobkit_footman_01, gobkit_knight_captain_01, gobkit_market_vendor_01,
  gobkit_peasant_militia_01, gobkit_shepherd_01.
- `mobs/` — the 9 Gobkit mobs primary picks (Gobkit, CC0-1.0):
  boarhelmspearman, gobkit_bloodiron_knight_01, gobkit_minion_a01,
  gobkit_sheet_ghost_01, gobkit_stitched_brute_01, gobkit_tomb_mummy_01,
  orcshieldbearer, werewolfcaptain, wolfqueen.
  The 4 KayKit skeleton GLBs are NOT included — they are already in
  `web/public/models/` on main.

## Licence

All 14 GLBs are CC0-1.0, source Gobkit, verified against
`package-manifest.json` before this branch was created. No QAL, unclear or
null-licence assets are on this branch. Register every model + licence +
source in `Docs/art/ASSET_REGISTER.csv` and `THIRD-PARTY-NOTICES.md` when
implementing, per the asset gate (`Docs/art/ASSET_GATE.md`).

## For the implementation sessions

- NPC session — branch `claude/artwork-impl-16-npc` (prompt 16):
  fetch this branch and take the 5 GLBs from `Docs/art/handover/npc/`
  plus the manifest. Do NOT edit character-owned files
  (`Game.ts`, `engine/models.ts`, `play/remote.ts`).
- Mobs session — branch `claude/artwork-impl-17-mobs` (prompt 17):
  fetch this branch and take the 9 GLBs from `Docs/art/handover/mobs/`
  plus the manifest. Do NOT edit character-owned files or any NPC crowd
  files. If a mob needs a model registration in `engine/models.ts`, record
  it in `Docs/mob-models-pending-registration.md` instead of editing it.
- Character session (prompt 15, PR #102) does not need this branch — its
  four KayKit bodies are already registered on main.

Fetch it with:

```bash
git fetch origin muse/artwork-handover-assets
git checkout muse/artwork-handover-assets -- Docs/art/handover/
```
