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

test("--corrected changes only what the two corrections reach, and equals its snapshot", () => {
  const corrected = fullReport(data, true);
  assert.equal(corrected, readFileSync(join(WEB_ROOT, "scripts/sim/campaign.corrected.snapshot.md"), "utf8"));
  const a = fullReport(data).split("\n"), b = corrected.split("\n");
  assert.equal(a.length, b.length);
  // the gate table (lines 9 to 15) is untouched: both gate foes are already paid for, or not yet met, at every gate
  for (let i = 8; i < 15; i++) assert.equal(a[i], b[i]);
  // profiles C to E kill every foe, so only the Act IV midpoint moves for them
  for (const i of [4, 5, 6]) assert.notEqual(a[i], b[i]);
  for (const i of [20, 21, 22, 26, 27, 28, 34, 35, 36]) assert.equal(a[i], b[i]);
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
