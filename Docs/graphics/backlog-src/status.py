# Verified implementation status, kept apart from the task cards. A task not listed is "open".
#   done     every acceptance criterion on the card is met and checked
#   partial  work exists; `remaining` says what is still missing against the card
# Each entry: (state, where it lives, what was verified and how, what remains)
# Add an entry only with evidence that can be re-run or opened. build.py renders the ledger from this.
STATUS = {
    "GX-A01": (
        "partial",
        "web/scripts/vq/ (vq-scenes.json, vq.mjs, lib.mjs, pw-shim.mjs, vq.test.mjs); Docs/graphics/vq/README.md; "
        "baseline in Docs/graphics/vq/baseline/low-1280x720-headless/. The files live in web/scripts/vq/, not at the "
        "web/scripts/ paths the card names",
        "HEADLESS only (SwiftShader, no GPU): `node scripts/vq/vq.mjs capture --baseline` wrote 41/41 images for the 34 scenes "
        "plus 2 dusk/night extras at Low 1280x720, 0 failed, 0 not settled; contact sheet written; `vq.mjs compare` of two "
        "runs of the same commit gave 41 pairs, median difference 2.7/255; `node --test scripts/vq/vq.test.mjs` passes. "
        "Settle-until-lighting-stable is in the script and holds the hour every frame",
        "Desktop High on a real GPU and Low/Medium on a named phone are not captured (no hardware): `--gpu` and `--cdp` "
        "exist but have never been run. No setWeather hook was added (Game.ts and harness.mjs untouched), so every scene "
        "uses the zone's built-in weather. Character close-ups are crops of the gameplay camera. Night measures 51% of "
        "noon brightness against a 35% rule: filed in Docs/graphics/vq/README.md, not fixed. Cookie intro frame and the Tanic close-up are "
        "not repeatable. Baseline is under Docs/graphics/vq/, not Docs/graphics/evidence/<date>/",
    ),
    "GX-A05": ("done",
               "web/scripts/check-assets.mjs, web/scripts/check-assets.test.mjs, web/scripts/fixtures/asset-gate/, "
               "Docs/art/ASSET_REGISTER.csv (class, web_delivery_ok, rights_evidence, placement), "
               "Docs/art/ASSET_GATE_EXCEPTIONS.json, Docs/art/ASSET_GATE.md; CI steps `npm run check:assets` and `npm test`",
               "`npm test` (scripts/check-assets.test.mjs): the gate exits 1 on fixtures/asset-gate/bad with one failure per broken rule "
               "(no register row, no licence, web_delivery_ok missing/unknown/unsupported, over triangle and texture limits, no LODs, "
               "non-KTX2 texture, name, pivot) and exits 0 on fixtures/asset-gate/good. `npm run check:assets` exits 0 on the repository: "
               "31 files, of which 29 pass only by a listed exception (15 with unknown rights waiting on D26; 14 greybox models without "
               "LODs, V6 names or KTX2). Limits of the check are listed in Docs/art/ASSET_GATE.md",
               ""),
}
