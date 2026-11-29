# Verified implementation status, kept apart from the task cards. A task not listed is "open".
#   done     every acceptance criterion on the card is met and checked
#   partial  work exists; `remaining` says what is still missing against the card
# Each entry: (state, where it lives, what was verified and how, what remains)
# Add an entry only with evidence that can be re-run or opened. build.py renders the ledger from this.
STATUS = {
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
