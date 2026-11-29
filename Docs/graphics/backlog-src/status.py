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
        "runs of the same commit gave 41 pairs, median difference 2.8/255; `node --test scripts/vq/vq.test.mjs` passes. "
        "Settle-until-lighting-stable is in the script and holds the hour every frame",
        "Desktop High on a real GPU and Low/Medium on a named phone are not captured (no hardware): `--gpu` and `--cdp` "
        "exist but have never been run. No setWeather hook was added (Game.ts and harness.mjs untouched), so every scene "
        "uses the zone's built-in weather. Character close-ups are crops of the gameplay camera. Night measures 52% of "
        "noon brightness against a 35% rule: filed in Docs/graphics/vq/README.md, not fixed. Cookie intro frame is not "
        "repeatable. Baseline is under Docs/graphics/vq/, not Docs/graphics/evidence/<date>/",
    ),
}
