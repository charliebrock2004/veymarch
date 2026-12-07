// Veyrmarch village props, authored with uilianks/kiln.
// Build with: node "$KILN_ROOT/bin/kiln.js" build web/scripts/kiln-props/veyrmarch.kx.js --out web/scripts/kiln-props/out
// The loom output is deliberately referenced by path so kiln embeds shared PBR maps in the GLB.
pal({
  stone: "#c8bda8", timber: "#3f2c24", thatch: "#9c7b42", cobble: "#77746d",
  iron: { color: "#34383a", metal: 0.82, rough: 0.28 },
  ember: { color: "#ff7b2c", emit: "#ff5a16", glow: 4 },
  emberL: { color: "#ffe06a", emit: "#ffb52e", glow: 6 },
  rope: "#8b7147",
})

model("crate",
  box(0.72, 0.72, 0.72, "timber"),
  sym("x", sym("z", box(0.09, 0.76, 0.09, { mat: "iron", pos: [0.32, -0.02, 0.32] }))),
  sym("z", box(0.76, 0.07, 0.07, { mat: "timber", pos: [0, 0.34, 0.36] }), box(0.76, 0.07, 0.07, { mat: "timber", pos: [0, -0.34, 0.36] })),
  box(0.08, 0.8, 0.04, { mat: "timber", pos: [0, 0, 0.37], rot: [0, 0, -32] }))

model("barrel",
  lathe([0.24, 0, 0.3, 0.08, 0.33, 0.42, 0.27, 0.86, 0.22, 0.95], { mat: "timber", sides: 12 }),
  [0.14, 0.76].map((y) => torus(0.31, 0.025, { mat: "iron", sides: 12, pos: [0, y, 0], rot: [90, 0, 0] })),
  cyl(0.25, 0.02, { mat: "cobble", sides: 12, pos: [0, 0.96, 0] }))

model("sack",
  sphere(0.33, { mat: "thatch", scale: [0.9, 1.2, 0.82], detail: 1 }),
  cyl(0.105, 0.08, { mat: "rope", sides: 8, pos: [0, 0.48, 0] }))

model("fence_segment",
  sym("x", cyl(0.075, 0.82, { mat: "timber", sides: 6, pos: [0.62, 0.41, 0] })),
  box(1.32, 0.09, 0.07, { mat: "timber", pos: [0, 0.24, 0] }),
  box(1.32, 0.09, 0.07, { mat: "timber", pos: [0, 0.56, 0] }),
  sym("x", cone(0.1, 0.16, { mat: "stone", sides: 5, pos: [0.62, 0.88, 0] })))

model("market_post",
  cyl(0.1, 2.15, { mat: "timber", sides: 7, pos: [0, 1.08, 0] }),
  box(0.18, 0.18, 0.18, { mat: "stone", pos: [0, 0.08, 0] }),
  cyl(0.12, 0.08, { mat: "iron", sides: 8, pos: [0, 2.08, 0] }))

model("market_roof",
  prism(2.25, 0.65, 1.35, { mat: "thatch", pos: [0, 0.35, 0] }),
  sym("x", cyl(0.07, 2.45, { mat: "timber", sides: 6, rot: [0, 0, 90], pos: [0.34, 0.18, 0] })))

model("stall_counter",
  box(1.85, 0.12, 0.72, { mat: "timber", pos: [0, 0.82, 0] }),
  sym("x", box(0.11, 0.78, 0.58, { mat: "timber", pos: [0.78, 0.4, 0] })),
  box(1.95, 0.08, 0.78, { mat: "stone", pos: [0, 0.9, 0] }))

model("torch",
  cyl(0.045, 0.82, { mat: "timber", sides: 6, pos: [0, 0.41, 0] }),
  cyl(0.075, 0.12, { mat: "iron", sides: 6, pos: [0, 0.84, 0] }),
  cone(0.1, 0.28, { mat: "ember", sides: 6, pos: [0, 1.0, 0] }),
  cone(0.055, 0.18, { mat: "emberL", sides: 5, pos: [0.02, 1.03, 0.02] }))

model("brazier",
  cyl(0.05, 0.65, { mat: "iron", sides: 8, pos: [0, 0.33, 0] }),
  cyl(0.35, 0.12, { mat: "iron", sides: 10, pos: [0, 0.68, 0] }),
  cone(0.22, 0.42, { mat: "ember", sides: 6, pos: [0, 0.88, 0] }),
  cone(0.11, 0.28, { mat: "emberL", sides: 5, pos: [0, 0.93, 0] }),
  rock(0.25, { mat: "cobble", squash: 0.5, pos: [0, 0.03, 0] }))

model("hay_bale",
  cyl(0.42, 0.95, { mat: "thatch", sides: 10, rot: [90, 0, 0], pos: [0, 0.42, 0] }),
  sym("x", cyl(0.025, 0.94, { mat: "rope", sides: 5, rot: [90, 0, 0], pos: [0.14, 0.42, 0] })))

model("stone_trough",
  box(1.2, 0.32, 0.62, { mat: "stone", pos: [0, 0.16, 0] }),
  box(0.88, 0.05, 0.38, { mat: "cobble", pos: [0, 0.34, 0] }))

pack("village_kit", ["crate", "barrel", "sack", "fence_segment", "market_post", "market_roof", "stall_counter", "torch", "brazier", "hay_bale", "stone_trough"], { cols: 4, spacing: 0.45 })
