# Gaps — character / NPC / mobs handover

Audited 8 Dec 2026 against `VEYRMARCH_CLAUDE_READY_ASSETS/` (1,352 files on disk at audit time;
manifest 1,113 entries) and `VEYRMARCH_ASSET_HANDOVER/MASTER_ASSET_MANIFEST.json` (592 entries:
330 SELECTED, 262 BACKUP — verified). Licence counts in the handover manifest verified:
64 QAL v1.0, 57 mixed CC-BY/CC0 (game-icons.net), 1 licence null, 1 unverified Meshy file.
Only confirmed-permissive (CC0, MIT, Apache 2.0, BSD) assets are in `package-manifest.json`.

Tri counts in the package manifest come from the curated manifest; 10/10 spot-checked by an
independent GLB parse on 8 Dec (all matched exactly). Backup/requires-work tri counts were
NOT individually re-parsed — they are manifest values.

## CHARACTER (player) — the headline gap

### Genuine gap: no realistic clip-compatible player/NPC body
- The only implementation-ready player bodies are the 4 KayKit adventurers
  (`adv_knight` 6,652 / `adv_barbarian` 6,269 / `adv_mage` 5,683 / `adv_rogue` 6,205 tris,
  all rigged, CC0 KayKit, all under the 16,000-tri `hero_character` cap).
- KayKit humanoids are **chibi** — D25: never ship as-is. The recovered character branch
  already did the proportion retune (see rebase-notes.md); the new character session
  keeps/verifies that retune, it does not re-do it and does not ship stock chibi.
- No realistic body exists anywhere in the curated library. The 3 Meshy `player-characters`
  backups (Rugged Low Poly Ranger 10,345 tris unrigged; low-poly wizard 4,542 unrigged;
  Bone Ranger 30,798 — over cap) are unrigged, Meshy-normalised (~1 m, Y-centred),
  identity by name + parse only, and need rigging + rescale + re-centre before use.
- The 8 `player-characters` in `23_PREPARATION_REQUIRED/` are worse: six are 1.1–2.0M tris
  (need heavy decimation/retopology); the two rigged ones (Heraldic Knight 19,609 tris /
  4 anims; male adventurer animate 11,432 tris / 4 anims) have unproven Meshy rig
  compatibility — the Batch 7 character-rig decision blocks all of them.
- **Dependency, not just a gap:** PR #92 (Graphics Batch 8 Phase 1: realistic human base,
  rig and locomotion, branch `codex/graphics-batch8`) is OPEN and MERGEABLE at audit time.
  It touches `web/src/game/engine/rig.ts`, `procedural-locomotion.ts`, `Game.ts`, `play/npcs.ts`.
  The realistic base, if it lands, is the answer to this gap. The character prompt therefore
  says: do NOT build a second realistic base; build on PR #92 if merged, otherwise work
  only the retuned KayKit bodies + rig clips and report the base as still missing.
- If neither the library nor PR #92 yields a realistic base, D25 applies: STOP and report
  what is missing and what it would cost. No paid generation in this handover (£0).

### Licence-blocked (excluded, pending Charlie's QAL decision)
- 3 Quaternius QAL v1.0 rigged villagers (the realistic-proportioned candidates):
  `quaternius_base_male` 2,104 tris / 11 anims, `quaternius_villager_female` 6,624 / 11,
  `quaternius_villager_male` 6,492 / 11. All in `22_LICENCE_REVIEW_REQUIRED/players/`.
  These are the closest thing to a realistic base in the library and they are blocked.
- 1 unverified Meshy rigged T-pose character (`meshy_medieval_t_pose_character_rigged`,
  12,788 tris / 4 anims) — provenance unresolved, excluded.
- If Charlie approves QAL use, the base-male + villagers become the character session's
  first job (retarget to the KayKit rig / PR #92 rig, verify clips). Until then: out.

### Meshy-1500 (read-only; do not wait for it)
- `meshy-1500/01-player-characters/` holds 20 GLBs at audit time (249 GLBs total across the
  mission folders; mission still running, ~249/1,500 by file count). They are download
  staging, NOT audited into the ready library except where the auditor already merged
  them (those appear above as backups / requires-work). No realistic player body has
  been confirmed from there. Do not count unfinished rows as ready.

## NPC (villagers / crowds)

### Ready — no gap for the first pass
- 5 Gobkit primaries, all rigged with 7 anims each, CC0-1.0 (Gobkit), all under the
  12,000-tri `npc` cap: footman 1,884 / knight captain 2,426 / market vendor 3,076 /
  peasant militia 2,588 / shepherd 4,436 tris.
- Caveat: Gobkit humanoid scale is **unverified** (audit notes report ~0.13–0.16 m extents
  for Gobkit humanoids). The NPC session must measure and rescale at implementation;
  do not assume real scale.
- The recovered NPC branch already shipped crowd bodies (druid / engineer / ranger
  variants + `build-npc-bodies.mjs` + KTX2 atlases) — see rebase-notes.md. The new NPC
  session integrates the 5 Gobkit primaries into that existing crowd system; it does
  not rebuild it.

### Needs work (not in this batch)
- 29 Meshy NPC backups: all unrigged (need rigging under the Batch 7 rig decision),
  several over the 12,000 cap (Iron Sentinel 57,908; fantasy guard 98,032; Rugged
  Wayfarer 25,662; Jovial Craftsman 23,015; Iron Forger 19,220). Usable only after
  decimation + rigging. Two are possibly statues/miniatures, identity unverified
  (Green Sentinel 945 tris, 0.49 m; Midnight Sentinel 2,644 tris, 0.8 m).
- 22 in `23_PREPARATION_REQUIRED/npcs/`: 7 rigged humanoids blocked on rig compatibility
  (Steppe Scout 1,998 tris / 6 anims is the lowest-tri rigged humanoid in the library;
  archer 8,088 / 11 anims; Lumber Carrier 8,454 / 5; Outrider 9,394 / 3; Silent
  Exorcist 5,264 / 2; Steadfast Miner 31,123 / 5; Crimson Harlequin 30,768 / 3),
  plus 6 figures at 282k–1.46M tris needing heavy decimation. None are batch-ready.

### Licence-blocked (excluded)
- 4 Quaternius QAL v1.0 NPCs: `quaternius_hunter_sera` 3,806 tris / 14 anims,
  `quaternius_kingdom_guard` 2,994 / 11, `quaternius_worker_female` 5,856 / 11,
  `quaternius_worker_male` 2,524 / 11. All in `22_LICENCE_REVIEW_REQUIRED/npcs/`.
  Realistic villagers; blocked pending Charlie's QAL decision.

### Missing entirely
- No female villager variant among the ready primaries (all 5 Gobkit primaries read
  male-coded by name/role; the Meshy Village Maiden / Forest Villager T-pose backups
  are unrigged). Female NPC coverage depends on the QAL worker-female (blocked) or
  a later Meshy-1500 row — list as a gap, do not invent one.
- No child / elder NPC bodies anywhere in the ready library.

## MOBS (enemies / creatures)

### Ready — no gap for the first pass
- 13 primaries, all rigged, all under the 12,000-tri `creature` cap:
  9 Gobkit (BoarHelmSpearman 2,536; OrcShieldBearer 2,936; WerewolfCaptain 3,204;
  WolfQueen 3,132; Bloodiron Knight 1,324; Sheet Ghost 968; Stitched Brute 2,260;
  Tomb Mummy 2,972; Minion 240 tris, 3 anims) + 4 KayKit skeletons (mage 4,588;
  minion 5,288; rogue 5,278; warrior 5,934 — all flagged `is_placeholder=true`,
  chibi skeletons already in-game; keep, do not re-add).
- The recovered character branch already did mob coat/build variation (procedural-animals
  coats). The new mobs session integrates the Gobkit primaries; it does not redo coats.

### Backups (usable after rigging/decimation only)
- 20 backups: 7 rigged KayKit (Monster 3,776; MonsterCostume 4,245; Paladin 5,658;
  PlantWarrior 6,138; Werewolf Man 3,408; skeleton duplicates) + Meshy unrigged
  (Orc Warrior 15,608 — over cap, decimate; Goblin Warrior 5,183; battle slime 4,064;
  Forest Snake 3,503; red demon boss 4,074; Emerald Wraith 5,120; Shadow Imp 2,174;
  Red-Eyed Zombie 532; Goblin Adventurer 542; Dragon Warrior 15,709 — over cap;
  Mistwalker 10,148; Goblin Low Poly 15,511 — over cap + placeholder).
- All Meshy backups are unrigged and Meshy-normalised (Y-centred, ~1–2 m) — rescale,
  re-centre (feet to y=0), rig before use.

### Needs work (not in this batch)
- 9 in `23_PREPARATION_REQUIRED/mobs/`: Skeleton Raider 31,452 tris rigged / 3 anims
  (2.6× cap — decimate first, rig compatibility unproven); kobold wolf 148,076;
  Amethyst Arachnid 9,512 rigged; Crimson Skyfire 4,603 rigged; model_20261012
  4,312 rigged (creature unidentified without a render); Geometric Cobra 1,542 rigged;
  Low Poly Rat 13,621 rigged (degenerate bounds in the audit — parse quirk);
  undead orc 180,972; true-low creature redesign 293,980.

### Licence-blocked (excluded)
- 10 Quaternius QAL v1.0 mobs: bandit 2,326 / goblin female 6,972 / goblin male 2,462 /
  black guard 5,402 / grave confessor 5,104 / keep knight 956 / necromancer 6,482 /
  witch 7,066 / zombie female 9,750 / zombie male 4,046. All rigged (11–15 anims),
  all under cap — the strongest realistic humanoid-enemy set in the library, and
  entirely blocked pending Charlie's QAL decision. If approved, these are the mobs
  session's second wave (after the Gobkit primaries).

### Missing entirely — bosses / Grave King
- **No true boss and no Grave King anywhere in the ready library.** Only 3 KayKit
  placeholders in `05_BOSSES/` (FrostGolem 9,214; Monstrosity 10,898; OrcBrute 12,314 —
  all `is_placeholder=true`, OrcBrute is 12,314 tris) + Hoarder backup (20,450).
  Bosses are out of this handover's scope; the mobs prompt must not attempt a boss.
  A boss/Grave King needs either a later Meshy-1500 row (`07-bosses-elites/` is
  empty at audit time), Charlie-approved generation, or a decision to build one
  from the red-demon-boss / Ironhide Warlord (149,150 tris, requires-work) bases.
- No gate-passing swords are in this handover (weapons are a separate batch);
  mobs use the weapons already in-game.

## Cross-cutting gaps (all three categories)
- **Armour/clothing:** out of scope for this handover by design. Library now holds
  6 armour + 3 clothing primaries (cp13/cp15) — not handed over here; the character
  session owns the rig and armour stays out.
- **Rig decision (Batch 7):** every rigged Meshy humanoid/creature in requires-work is
  blocked until the character-rig decision lands (Meshy animate-rig compatibility
  unproven). Nothing in this handover depends on it — all primaries use the KayKit /
  Gobkit rigs already in-game.
- **Scale/origin:** every Meshy file is Y-centred and Meshy-normalised (~1–2 m max
  dimension). Rescale + re-centre (feet to y=0) at implementation, every time.
- **QAL total in scope:** 22 entries across players/npcs/mobs/wildlife in the handover
  manifest are QAL (3 players + 4 NPCs + 10 mobs + 5 wildlife animals). The 5 QAL
  animals (deer, horse, husky, stag, wolf) are already replaced by the standing
  procedural-animals decision — do not reopen. The other 17 are the QAL decision
  Charlie owes.
