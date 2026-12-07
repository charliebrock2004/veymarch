// Veyrmarch village surfaces, authored with uilianks/loom.
// Build with: node "$LOOM_ROOT/bin/loom.js" build web/scripts/loom-materials/veyrmarch.tx.js --out web/scripts/loom-materials/out --size 512

pal({
  stone: "#c8bda8", stoneL: "#e0d7c5", stoneD: "#81796c", mortar: "#9a9182", grime: "#514a40",
  timber: "#3f2c24", timberL: "#78523a", timberD: "#211815", grain: "#9a6a48",
  straw: "#9c7b42", strawL: "#c2a463", strawD: "#5e4728",
  cobble: "#77746d", cobbleL: "#a39f92", cobbleD: "#484640", mud: "#39332b",
})

// Pale, irregular masonry for plinths, posts and the market counter.
{
  const b = bricks({ rows: 8, cols: 5, gap: 0.016, bevel: 0.018, wobble: 0.45, seed: 17 }).as("stone")
  const grit = noise({ scale: 28, octaves: 4, seed: 18 })
  const wear = b.mask.invert().mul(0.45).max(grit.threshold(0.82, 0.08))
  material("pale_stone", { size: 512, depth: 0.04 }, {
    height: b.mul(0.72).add(grit.mul(0.1)).sub(wear.mul(0.08)),
    color: ramp(b.id.mix(grit, 0.3), ["stoneD", "stone", "stoneL"]).mix("mortar", b.mask.invert()).mix("grime", wear.mul(0.55)),
    rough: grit.levels(0, 1, 0.7, 0.94),
  })
}

// Dark, worn timber with directional grain and softened edges.
{
  const p = planks({ rows: 7, per: 2, gap: 0.008, bevel: 0.014, seed: 23 }).as("timber")
  const n = noise({ scale: [36, 7], octaves: 3, seed: 24 })
  const scuff = n.threshold(0.72, 0.13).mul(p.mask)
  material("dark_timber", { size: 512, depth: 0.025 }, {
    height: p.mul(0.62).add(p.grain.mul(0.24)).sub(scuff.mul(0.06)),
    color: ramp(p.grain.mix(n, 0.22), ["timberD", "timber", "timberL"]).mix("grain", scuff.mul(0.2)),
    rough: p.grain.levels(0, 1, 0.58, 0.88),
  })
}

// Straw bundles for thatch, sacks and hay bales.
{
  const s = stripes({ count: 32, dir: "v", soft: 0.08 }).warp(noise({ scale: 5, seed: 31 }), 0.08).as("straw")
  const fibers = ridged({ scale: 42, octaves: 2, seed: 32 })
  material("thatch", { size: 512, depth: 0.03 }, {
    height: s.mul(0.42).add(fibers.mul(0.16)),
    color: ramp(s.mix(fibers, 0.3), ["strawD", "straw", "strawL"]),
    rough: fibers.levels(0, 1, 0.8, 0.98),
  })
}

// Cobble for stall feet, braziers and the village hardstand.
{
  const c = cells({ scale: 8, jitter: 0.82, seed: 41 })
  const stones = c.edge.smooth(0.035, 0.22)
  const grit = noise({ scale: 20, octaves: 4, seed: 42 })
  const gaps = stones.invert()
  material("cobble", { size: 512, depth: 0.045 }, {
    height: stones.mul(0.82).add(grit.mul(0.12)).mix(0.16, gaps),
    color: ramp(c.id.mix(grit, 0.35), ["cobbleD", "cobble", "cobbleL"]).mix("mud", gaps.mul(0.8)),
    rough: grit.levels(0, 1, 0.68, 0.94),
  })
}
