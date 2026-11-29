# Quest, narrative and progression map

Written 29 November 2026 from `eb6ca56`. Source data: `web/src/game/data/quests.ts` (mirrored in `vm_quests`), `items.ts`, `shops.ts`, `explore.ts`, `mining.ts`, `naming.ts`, `progression.ts`, `server/seed.sql` (loot, spawns, nodes, flag rules, shrines, stations), and the NPC files. Design intent is in `GAMEPLAY_EXPERIENCE_AND_CAMPAIGN_DESIGN.md`. Items marked **[Proposal]** need owner approval (campaign design §9).

## 1. World flags and unlock graph (as shipped)

| Flag | Set by | Opens / changes | Rule (`vm_world_flag_rules`) |
| --- | --- | --- | --- |
| `slab` | Pushing the weight in the castle hall | Castle inner door | none |
| `nursery` | After the rocking horse (`dh`) | Nursery | needs foe `dh` |
| `cookie` | Cookie's death (`vm_boss_hit`) | `seal_cookie`, castle back gate | boss |
| `gate` | Opening the Green Gate | Kingsroad east (`over_kingdom`) | needs `cookie` |
| `kennel_plates`, `kennel_gate` | Kennels puzzle; the Kennelmaster (`knm`) | Kennel run; Boe's den | `kennel_gate` needs foe `knm` |
| `boe` | Boe's death | Kennel back exit; Kingdom lines change | boss |
| `causeway` | `q_causeway` (server) | `kingdom_mire` | quest only |
| `keep_winch`, `armoury`, `crypt` | Keep gatehouse, armoury (`kk1`), crypt | Keep interior route | `armoury` needs foe `kk1`; `crypt` needs `armoury` |
| `finlay` | Finlay's death | `keep_waste` (Chapter II road; **shut online**) | boss |
| `citadel_gate` | The Grave Confessor (`wgc`) | `waste_citadel` | needs foe `wgc` |
| `grave_king` | Grave King's death | Citadel back exit | boss |

Character flags: `talked`, `voss`, `ember`, `ended`, plus one per boss killed. Member flags: shrines `sh_*`, caches.

```
q_bell ─▶ q_cookie ─[cookie]─▶ q_gate ─[gate]─▶ q_collar ─[boe]─┐
                                  └──────▶ q_oath ──────────────┴─▶ q_causeway ─[causeway]─▶ q_keep ─[finlay]─▶ q_wasteland ─[citadel_gate, grave_king]─▶ (ending)
```

## 2. Main quests

For each: why the player cares (C), what they do (D), where (W), what makes it interesting (I), on completion (X), reward (R), how it advances the campaign (A). "Now" is the shipped version; "Target" is the redesign.

### `q_bell` — *The Bell* (giver: Tanic)

| | Now | Target |
| --- | --- | --- |
| C | Told to | The cold open: the player lost to the dead and woke in a stranger's village. Tanic seems to know something |
| D | Talk; have any weapon; talk | Talk; gather; craft the knife; **save the sheep pen from a wolf** (Sera); talk |
| W | Hearthfen | Hearthfen and the forest edge |
| I | — | The first fight is a rescue, not a test |
| X | Quest done | Tanic patches the player up (healing taught) |
| R | 80 XP, 10 crowns | Same + 2 bandages |
| A | Unlocks `q_cookie` | Tanic points at the castle |

### `q_cookie` — *The Nursery on the Hill* (Tanic)

| | Now | Target |
| --- | --- | --- |
| C | Told to | The toys are waking at night (Toy Aggro); the children's rhyme names Cookie |
| D | Reach castle; `slab`; `nursery`; boss Cookie | Same, with the music-box stalls (Toy Aggro) on the approach |
| I | The castle puzzles exist | Toys as a regional threat; the boss's personality |
| X | Gate key | The forest goes quiet; children's new rhyme; **[Proposal P4]** Tanic's first reveal at the gate |
| R | 250 XP, 40 crowns; Cookie's Blade, Pick, Core | Same |
| A | `q_gate` | Same |

### `q_gate` — *The Green Gate* (Tanic)

| | Now | Target |
| --- | --- | --- |
| C | Next road | The Kingdom's towers have been on the horizon since minute one |
| D | Open the gate; reach the Kingdom; talk to Voss | Same; Voss demands an oath (`q_oath`) before he trusts the player |
| I | "KINGDOM UNLOCKED" banner | Arriving at Harrenvale's market: Law is introduced by a guard |
| R | 200 XP, 60 crowns, a draught | Same |
| A | `q_collar`, sides | Same |

### `q_collar` — *The Red Collar* (Elspeth)

| | Now | Target |
| --- | --- | --- |
| C | A quest | Elspeth's dog. Her refusal to admit he is hers (bible) |
| D | Reach Hunt; reach Kennels; kill the Kennelmaster; boss Boe; give the collar | Same, and Elspeth gives the **Hound Bell before** the Kennels |
| I | Boe's fight | The choice to sheathe at the intro |
| X | Elspeth's lines change | **[P3]** Boe sleeps and returns |
| R | 600 XP, 150 crowns, Hound Bell | Same; returning the collar upgrades the bell |
| A | Required for `q_causeway` | Same |

### `q_causeway` — *The Causeway Chain* (Voss)

| | Now | Target |
| --- | --- | --- |
| C | A quest | Voss's ledger: the causeway was sealed with his wax the week Finlay left |
| D | Reach Mire; talk to Phem; give 3 (rotcap); kill 4 drowned; talk | Reach Drear in rising water; help Phem ring the bells while the drowned climb the boardwalks (a short defence); talk |
| I | Errand + kill count | Rot, knee-deep water, the bells as a mechanic |
| R | 700 XP, 200 crowns, 3 Rot Tonic | Same |
| A | `q_keep` | Same |

### `q_keep` — *The Black Keep* (Phem)

| | Now | Target |
| --- | --- | --- |
| C | "Finlay … never came out" | The Keep's guard still follows his last order; Voss's struck-out name |
| D | Reach Keep; kill 3 black guards; climb; boss Finlay | Winch, armoury, crypt route (exists) with the **Black Knight's oath** side story in the crypt; boss |
| I | Finlay's rite | Same, plus the broken ring arena |
| X | "TO BE CONTINUED" (online: shut) | **[P1]** Finlay walks into the rain; the stair down opens (online after MP-10) |
| R | 1,200 XP, 400 crowns | Same |
| A | `q_wasteland` | Same |

### `q_wasteland` — *The Grave King* (Caldus)

| | Now | Target |
| --- | --- | --- |
| C | Caldus asks | The dead are marching to a roll; **[P2]** the player's own name is on it |
| D | Reach waste; talk Caldus; kill 6 skeletons; kill 2 necromancers; `citadel_gate`; reach citadel; boss | Reach; Caldus; **lay three named dead to rest** (replaces the 6-skeleton count); silence the towers (2 necromancers); the Confessor; the Citadel; the rebuilt Grave King |
| I | Kill counts | Naming, the roll-hall, the court mechanics |
| X | "TO BE CONTINUED" with Finlay's text | `q_epilogue` |
| R | 3,000 XP, 800 crowns, 3 Last Rites | Same |
| A | Ending | Epilogue |

### `q_epilogue` — *The Salt Road* (new; Tanic)

| | Target |
| --- | --- |
| C | The village has changed because of what the player did |
| D | Return to Hearthfen; the bell; Tanic at the fire; the view from the hill |
| X | Credits; free play; Chapter One complete |
| R | The March-Warden's whistle **[P5]** (opens the Wardens' Rest); title "Who the March Forgot" |
| A | Endgame (campaign design §10) |

## 3. Side quests: keep, rewrite, or replace

| Id | Giver | Now | Action | Target |
| --- | --- | --- | --- | --- |
| `q_wolves` | Sera | Kill 5 wolves | **Rewrite** into `q_bell`'s sheep-pen rescue + a follow-up hunt of the **Grey Matron** (Hunt, endgame) | Teaches packs |
| `q_mara` | Mara | Give 4 | **Rewrite**: Mara's forge lesson (copper sword crafted with her) | Teaches forging |
| `q_penn` | Old Penn | Give 4 | **Fold** into the Toy Soldiers story (Penn kept the mill) | — |
| `q_oath` | Voss | Kill 5 bandits | **Keep, extend**: the oath at the market cross; Law begins | Required for the causeway |
| `q_coal` | Holt | Give 4 | **Replace** with *Maren's Name* (below) | — |
| `q_patrol` | Maree | Kill 3 deserters | **Keep, rewrite steps**: find the missing patrol (bible "missing patrol"); the deserters were the patrol | — |
| `q_hounds` | Aldo | Kill 4 hounds | **Fold** into the Kennel Widow hunt | — |
| `q_stew` | Odo | Give 3 | **Cut**; Odo's tavern becomes the place rumours are bought | — |
| `q_hides` | Brannoc | Give 3 | **Cut**; houndhide recipes stay | — |
| `q_witches` | Liss | Kill 2 witches | **Rewrite**: *the Bell under the Water* | — |
| `q_last_rites` | Caldus | Kill 5 zombies; give tallow, dust | **Keep**, rewritten so the materials are for the rites of named dead | — |

**New authored side stories (six, one per region pair, each with a place, a person and a turn).**

| Story | Region | NPCs | Hook | Turn | Reward |
| --- | --- | --- | --- | --- | --- |
| *The Toy Soldiers* | Forest | Penn, Wren, Bryn | A toy soldier under the mill; Penn says he never kept toys | Penn hid the nursery's soldiers to keep them from Cookie; one of them is still "on duty" in the castle | Penn's honey-draught recipe; a tin soldier trinket (+threat in co-op) |
| *Maren's Name* | Kingdom → Waste | Holt (the smith) | Holt asks after a sister lost on the March | Her grave is in the Wasteland (`g_waste_maren`, Maren Holt, exists): laying her to rest and returning lets Holt reforge a unique | Unlocks reforging at Holt's |
| *The Missing Patrol* | Kingdom | Sister Maree, Voss | A patrol never returned | The deserters are the patrol, abandoned by the ledger; the player chooses: bring them in (Law) or let them go (they appear later in the Mire, helping) | Choice-based |
| *The Bell under the Water* | Mire | Liss, Phem | A clean bell silences a witch patrol (bible) | Ringing it frees the drowned choir for one night; the witches' leader (the Bell Witch hunt) | Rot immunity charm |
| *The Champion's Oath* | Keep | — (stones, the crypt) | A champion's shield in the crypt | The bible's Black Knight: oath-bound to hold for a captain (Finlay) who never returned; the player can release the oath at his tomb | Champion's shield (best kite shield) |
| *The Last Drummer* | Waste | Caldus | Tam Greel, aged eleven, drummer (exists) | The drummer's ghost keeps the dead marching in time; laying him to rest halves the Wasteland's patrols | Drum trinket (co-op shout) |

## 4. NPC arcs

| NPC | Where | Arc across the campaign | Lines today | Add |
| --- | --- | --- | --- | --- |
| **Tanic** | Hearthfen | The adjutant who failed a seal; recognises the Unmarked | First quests; ember | Reveal at Cookie, reveal at epilogue (P4) |
| **Elspeth** | Harrenvale | Denial → grief → Boe home (P3) | Post-boss lines | Gives the bell before the Kennels |
| **Castellan Voss** | Harrenvale | Ledger keeper; strikes Finlay's name | `after: finlay` exists | The Missing Patrol choice changes his attitude |
| **Mother Phem** | Drear | Keeps the drowned back with bells | Exists | The bell defence |
| **Brother Caldus** | Wasteland | Buries what will stay buried | Exists | Becomes the chapel keeper after the King |
| **Holt** | Harrenvale | A smith who lost his sister | Exists | Maren's Name; reforging |
| **Sera** | Hearthfen | Hunter; the first fight | Exists | The Grey Matron hunt |
| **Liss** | Mire | Boat-shop; knows things | Exists | The Bell |
| **Penn, Wren, Bryn** | Hearthfen | The nursery's memory | Exist | Toy Soldiers |

**Rename** the Hearthfen villagers Holt, Elspeth and Old Maree (`npcs.ts` v1–v3) to avoid collisions with the Harrenvale characters. Suggested: Harl, Edda, Old Mabry.

**Reactivity rules** (most already exist): every named NPC has at least one line after each boss flag and one Mark remark. Villagers react to deaths (Much-Buried) and to the player's equipped unique ("Is that Cookie's? Put it away, the children will see").

## 5. Character progression

**Levels.** Keep the cap (25) and the curve (`LEVEL_XP`). Change the **level gates** on `q_keep` (11) and `q_wasteland` (15) from hard requirements to **recommendations**: the quest is offered with a warning. This removes the grind bottleneck (audit §4) without touching any saved level. Target: main path only ends around level 17–19; with side stories and places, 20–21; levels 21–25 come from endgame content.

**Level value.** Each level keeps +9 HP / +3 stamina / +3% power, and adds one **Discipline point** (D1).

**Marks → Disciplines (D1, recommended option c).**

- Marks stay automatic and evidence-earned.
- Talent nodes become **Disciplines**, grouped by Mark: Might under Beast-Blooded / Manhunter / Warden's Bane, Guard under Still Hand / Much-Buried, Way under Ghoststep / Wayfarer, Ember under Maker's Hands.
- A node opens when its Mark reaches rank I (or II for the tier-2 nodes).
- Points come from levels.
- Weapon-family Marks (R-02) add one move per family.

**Migration.** Spent talent points stay spent and owned nodes stay owned even if their Mark is lower; only *new* purchases need the evidence.

## 6. Equipment

### 6.1 Tiers and progression (target)

| Tier | Metal | Where | Weapons (families) | Armour | Gate |
| --- | --- | --- | --- | --- | --- |
| 1 | Flint, wood | Forest | Stone knife | Leather | — |
| 3 | Copper | Forest creek | Copper sword | — | Stone pick |
| 4 | Iron | Forest (after Cookie), Kingdom | Sword, axe, mace, spear (+ iron dagger new) | Iron | **Cookie's Pickaxe** (Iron Pick no longer sold) |
| 5 | Steel (iron + coal) | Harrenvale | Sword, dagger, greatsword (+ steel axe, mace, spear new) | Steel, Houndhide (set) | Coal (Kingdom) |
| 6 | Black iron | Mire, Keep | Sword (+ black-iron dagger, spear new) | (Black Knight set, unique) | **Fangbreaker** (Boe's Fang) |
| 7 | Grave iron | Wasteland | Sword, axe (+ grave-iron mace, spear, dagger new) | Grave iron | Fangbreaker for nodes; **Soulbreaker** for the ossuary and the Ossuary Deep's veins |

### 6.2 Sets

| Set | Bonus today | Target bonus (changes play) |
| --- | --- | --- |
| Houndhide (Pack Runner) | Stamina returns 25% faster | Keep; **plus** sprinting does not alert foes (stealth approach) |
| Black Knight's Oath | +15% damage, blocking costs half | Keep; **plus** a perfect parry restores 15 stamina. Makes it the parry set |
| Grave Iron (new 3-piece) | — | Damage taken while at full stamina −15% (a tank set) |
| Gilded variants | — | Cosmetic, endgame |

### 6.3 Modifiers

Keep Keen, Heavy, Balanced, Sturdy, of the Fleet. Add a crown cost to enchanting (§7) so modifiers become a sink.

## 7. Economy

### 7.1 Crown flows (estimated from data: one clear, all quests)

| Act | Income (quests + bosses + coin drops + caches/walls) | Things worth buying | Balance |
| --- | --- | --- | --- |
| I | ~300 | Bandages, stone pick | Tight (good) |
| II | ~1,500 | Steel sword 320, iron and steel armour (~500 for a steel kit), draughts | Healthy |
| III | ~2,100 | Liss's draughts and herbs; little else | Surplus begins |
| IV | ~3,900 | Nothing (no shop) | Large surplus |

### 7.2 Sinks to add

| Sink | Where | Cost |
| --- | --- | --- |
| Reforging uniques | Holt (after Maren's Name) | 200 / 400 / 800 / 1,600 crowns per tier + metal |
| Enchanting modifiers | Harrenvale enchanter | + 60–300 crowns by tier |
| Law fines | Harrenvale | 20–80 |
| Caldus's chapel shop | Wasteland (after the King) | Last Rites, grave-iron fittings, cosmetics |
| Rumours | Odo's tavern | 10–40 per rumour, leading to places and hunts |
| Cosmetic dyes and trophy plaques | Mara | 50–500 |

Selling stays at 30% of value.

**Targets** (validated by the E2E economy metrics, not asserted):

- the player can afford about 70% of what they want in each act;
- crowns never exceed about 3,000 unspent before the epilogue.

## 8. Resource progression map

| Material | Where (nodes / drops) | Used for | Act | Target change |
| --- | --- | --- | --- | --- |
| Wood, flint, fibre, stone | Forest nodes | Knife, bench gear, bandages, shields | I | — |
| Bone | Wolves, deer, dead | Leather boots, dagger | I–IV | Add: Ember fan reagent |
| Leather | Wolves, deer, goblins, shop | Leather armour; fittings in most recipes | I–IV | — |
| Copper | Forest creek (pick 2) | Copper sword, copper pick | I | — |
| Iron | Forest after Cookie; Kingdom quarries | Iron gear, steel | II | Requires Cookie's Pickaxe |
| Coal | Kingdom outcrops, Wenna's market | Steel, ember shards | II | — |
| Steel | Crafted; Holt, Liss | Steel gear, houndhide coat, modifiers | II–III | — |
| Wheat, meat, marigold | Kingdom, Hunt | Food, draughts | II | Food gives short buffs (cooking, R-06) |
| Hound hide | Black wolves, kennel hounds | Houndhide set | II | — |
| Boe's Fang | Boe | Fangbreaker | II | — |
| Rotcap, widowsveil | Mire | Rot Tonic (cures rot), greater draughts | III | Rot gives rotcap a purpose |
| Black iron | Mire, Keep nodes; Keep foes | Black-iron weapons; grave-iron recipes | III–IV | — |
| Ember shard | Crafted; witches, ghosts | Ember sword, modifiers | II–IV | Ember fan (charged spell) |
| Grave iron | Wasteland nodes; undead knights | Grave-iron gear; reforging tier 7 | IV | — |
| Grave dust, tallow | Undead | Last Rites | IV | Rites for named dead (story) |
| Ruined banner | Standard Bearer | Nothing | IV | **Give a job**: Gilded cosmetic set, or cut |

## 9. Save compatibility and migration

| Change | Stored where | Migration | Test |
| --- | --- | --- | --- |
| Quest rewrites (new steps) | `vm_characters.quests` `{s, b, done}` | A quest in progress keeps its step index **if** the step kind is unchanged; otherwise it is mapped to the nearest equivalent step by a per-quest table; completed quests stay done and are never re-offered | Fixture characters at every step of every main quest |
| Cut side quests | Same | Completed: kept as done. In progress: auto-completed with their old reward on next load | Fixture |
| New `q_epilogue` | Same | Offered to anyone with `grave_king` | Fixture with the Grave King dead |
| Iron Pick removed from stock | Shop data | Owned picks stay | — |
| Talents → Disciplines | Codex `tal` / server codex | Owned nodes kept | `talents.test.ts` extended |
| Reforging | `vm_items.tier` (new, nullable) | Null = original stats | RPC test |
| Level gates soft | Quest data | No stored change | — |
| NPC renames | Client data | No stored change | — |
| Grave King rebuild | Boss module; `vm_bosses` unchanged | Worlds where he is dead stay dead | Fixture |
