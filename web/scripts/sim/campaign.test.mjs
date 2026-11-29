// EC-00: the simulator's output is pinned. A change to XP, loot, quests, caches, walls or bounties fails here until
// the new tables are reviewed: the reference results get a new dated file, and `npm run sim > scripts/sim/campaign.snapshot.md`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { WEB_ROOT, crownsReport, fullReport, loadData, referenceReport } from "./campaign.mjs";

const data = await loadData();

test("the simulator reproduces Docs/design/sim/RESULTS_2026-11-29.md exactly", () => {
  assert.equal(referenceReport(data), readFileSync(join(WEB_ROOT, "../Docs/design/sim/RESULTS_2026-11-29.md"), "utf8"));
});

test("the full output, with caches, walls and bounties in crowns, equals the snapshot", () => {
  assert.equal(fullReport(data), readFileSync(join(WEB_ROOT, "scripts/sim/campaign.snapshot.md"), "utf8"));
});

test("caches, walls and bounties only add crowns", () => {
  const cells = (line) => line.split("|").map((c) => c.trim());
  const nums = (cell) => cell.split(" / ").map((n) => Number(n.replaceAll(",", "")));
  const lines = crownsReport(data).trim().split("\n").slice(2);
  assert.equal(lines.length, 5);
  for (const line of lines) {
    const [, , base, caches, walls, bounties, all] = cells(line);
    nums(all).forEach((total, i) => {
      assert.ok(total >= nums(base)[i], line);
      assert.ok(Math.abs(total - (nums(base)[i] + nums(caches)[i] + nums(walls)[i] + nums(bounties)[i])) <= 2, line);
    });
  }
});
