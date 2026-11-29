# Owner decisions (D1–D21)

Every decision is **open** until the owner records a choice here. Only the owner changes a status: a commit by the owner, or a pull request the owner approves with the text "approved D<n>". Silence is not approval. The questions, advantages and what each blocks are in `AAA_QUALITY_UPGRADE_PLAN.md` §6.

| ID | Question | Options | Recommendation (not approval) | Status | Owner's choice | Date | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | How do Marks and Talents fit together? | (a) keep both; (b) remove Talents; (c) evidence-gated Disciplines | (c) | open | — | — | — |
| D2 | Which platform is production? | Web / Unity / hybrid | Web; freeze Unity; re-evaluate after the gate (Q-07 deferred) | open | — | — | — |
| D3 | Should `main` become the production branch? | (a) merge PR #1 (fast-forward), switch Vercel to `main`; (b) keep deploying from the Devin branch | (a) after P0-03a evidence | open | — | — | — |
| D4 | What art direction for characters? | (a) KayKit proportions; (b) custom stylised-real base | (b) for the player and named NPCs; KayKit for crowds | open | — | — | — |
| D5 | What art budget? | £0 / modest commissions / an outsourced team | Modest: the player base and rig first; boss models only after their mechanics are playable | open | — | — | — |
| D6 | Reference devices? | Buy / borrow / none | Borrow or buy the five in §4 | open | — | — | — |
| D7 | Error reporting? | A hosted free tier / self-hosted / none | A hosted free tier, no personal data, opt-out | open | — | — | — |
| D8 | Realtime identity? | Anonymous sign-in / minted JWT / stay public | Spike, then one of the first two; never stay public | open | — | — | — |
| D9 | Supabase plan and a test project? | Free / Pro; a separate test project | A free test project now; Pro before more than one simultaneous four-player world | open | — | — | — |
| D10 | An authoritative host (Stage C)? | Durable Objects / a Node service / none yet | None yet; decide after MP-30S | open | — | — | — |
| D11 | Which co-op numbers? | Config A (hp 1.0/2.0/3.1/4.3, dmg 1.0/1.10/1.20/1.30) / Config B (hp 1.0/1.8/2.6/3.4) | Config A as default data; test both in MP-51 | open | — | — | — |
| D12 | Revive rules? | MP design §6.1 table / variations | Approve as starting data | open | — | — | — |
| D13 | How is health persisted? | Full reset / bounded persistence | Bounded persistence | open | — | — | — |
| D14 | Chapter II online scope? | Ship without naming / wait for naming online | Ship Chapter II behind the flag; naming online before Act IV online | open | — | — | — |
| D15 | Finlay vs Finster (canon)? | P1 Finlay *is* Finster / rename / keep both | P1 | open | — | — | — |
| D16 | Campaign order? | Accept the shipped order / restore the bible's | Accept the shipped order | open | — | — | — |
| D17 | Epilogue and telemetry? | Approve the campaign §8 ending; approve opt-in telemetry | Approve the epilogue's approved elements now; proposals case by case; telemetry opt-in | open | — | — | — |
| D18 | Canon proposals P2–P5? | Approve or reject each | Owner's call; none is needed for mechanics | open | — | — | — |
| D19 | Cuts and simplifications? | Bounties → Hunts, errands cut, the Iron Pick off sale, no free jump, three status effects | Approve | open | — | — | — |
| D20 | the default gamepad layout? | (a) the V5 layout: A interact, B roll, RT heavy, X swap, with "Classic" as an option; (b) keep today's layout as the default with V5 as an option | (a), with a one-time change card | open | — | — | — |
| D21 | if the Medium shadow pass cannot fit 55 calls after the budget recovery, what then? | (a) a 25 m shadow distance; (b) one cascade; (c) blob shadows + actor-only shadows; (d) raise the Medium budget | Choose among (a)–(c) on the BENCH-02 evidence; never (d) without a real-device measurement | open | — | — | — |
