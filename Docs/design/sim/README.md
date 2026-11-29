# Campaign simulator (reference, V5)

A deterministic expected-value model of XP, levels and crowns over the campaign, read from the shipped data. It is the reference for task **EC-00**, which ports it to `web/scripts/sim/` and runs it in CI. It is documentation tooling, and the game does not import it.

## Run

From the repository root:

```
export VEYR_ROOT=$PWD VEYR_SIM_OUT=/tmp/veyr-sim
mkdir -p $VEYR_SIM_OUT
(cd web && node --experimental-strip-types ../Docs/design/sim/dumpjson.ts "$PWD" > $VEYR_SIM_OUT/data.json)
python3 Docs/design/sim/parse.py
python3 Docs/design/sim/report.py
```

The script was run on Node 22.23 and Python 3. Run on `eb6ca56`, the output is `RESULTS_2026-11-29.md`.

## Model

**Data read:**

- spawns, foe XP and coin loot from `web/server/seed.sql`;
- quests (XP, crowns, kill steps, prerequisites) from `data/quests.ts`;
- boss XP and crowns from `data/bosses.ts`;
- `LEVEL_XP` from `data/progression.ts`.

**How kills are counted.**

- The parameter *k* is the share of each zone's spawns killed once.
- Kill steps a quest needs beyond *k* are added as extra kills.
- A completionist re-clears half the respawning spawns.

**Not modelled.**

- Crowns from caches, walls, bounties and sales.
- Deaths.
- Party XP splitting (co-op): today only the last-hit player gets XP for normal foes, see the MP design §11.

**The main path includes `q_oath`**, because `q_causeway` requires it. Leaving it out undercounts by 300 XP, and that was the cause of V4's "263 XP short" figure.
