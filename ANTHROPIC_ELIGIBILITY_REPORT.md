# Claude for Open Source: eligibility report

Date: 2026-12-04. Prepared by Claude (AI coding agent) for the repository owner.

**Bottom line: the owner is not eligible today and cannot be before 2028-08-01**, when the GitHub account reaches the required 2 years. No Maintainer-track threshold is met either. Tickwright is a credible start towards a *genuine* future application, mainly through real adoption and outside contributors, but that takes months of honest community work. Nothing in this report should be read as a prediction that an application will be accepted; acceptance is at Anthropic's discretion and the programme is capped.

## Sources

Requirements were read on 2026-12-04 from Anthropic's public pages:

- Programme page: `https://claude.com/contact-sales/claude-for-oss`
- Programme terms: `https://www.anthropic.com/claude-for-oss-terms`

Terms can change. Re-read both pages before applying; where this report and the current terms differ, the terms win.

Evidence was collected through the GitHub REST API, the repositories' Git history and the NuGet registry. The account creation date was read from the GitHub API. Contributions to other people's repositories could not be searched reliably from this session; that row is marked unverified rather than guessed.

## General requirements (all must hold)

| Requirement | Evidence | Status | How the owner can verify |
| --- | --- | --- | --- |
| Natural person, 18 or over | Not knowable from the repository | Owner to confirm | Self-declaration |
| GitHub account in good standing, at least 2 years old | Account `charliebrock2004` was created **2026-08-01** (GitHub API, checked 2026-12-04): about 4 months old | **Not met. Earliest possible date: 2028-08-01** | `https://api.github.com/users/charliebrock2004` → `created_at` |
| Public open-source activity in the last 90 days | Active development of Tickwright (Apache-2.0) in December 2026, but the repository is still private. Veyrmarch is public but has no open-source licence | **Not yet met**; met once Tickwright is public and activity continues | The public commit history of `charliebrock2004/tickwright` |
| Maintains or contributes to an OSI-licensed project | Tickwright is licensed Apache-2.0 (OSI-approved) in `charliebrock2004/tickwright`. On 2026-12-04 the repository is still **private** | **Met once the repository is public** | The repository page shows Public and the Apache-2.0 licence |
| Not an Anthropic employee | Not knowable from the repository | Owner to confirm | Self-declaration |

## Maintainer track (any one route)

| Route (as stated in the terms) | Verified evidence today | Shortfall | Realistic? | Work needed | How to verify later |
| --- | --- | --- | --- | --- | --- |
| 500+ dependent repositories, or 100+ dependent packages | 0. The packages are not yet on nuget.org. | 500 repos / 100 packages | Not within a year for a new niche library. Possible over several years only if Tickwright becomes a standard dependency. | Publish, document, keep it useful; let use grow on its own | GitHub "Used by" / dependency graph; NuGet "Used by"; libraries.io |
| 200,000+ monthly downloads | 0 | 200,000/month | No. Niche game-networking libraries rarely reach this. | — | NuGet package statistics |
| Listed committer of a recognised foundation or language project | None found | Full | Only through long-term contribution to such a project (e.g. a .NET Foundation project), which is independent of Tickwright | Contribute to an existing foundation project until invited as a committer | The project's public committer list |
| 100+ merged pull requests into repositories you don't own, in the last 12 months | Not visible to this session. A search returned 0, but the session's access restrictions make that search unreliable. | Likely close to the full 100 | Possible in 12 months with steady, substantive work: fixes and features in libraries the owner actually uses. Trivial or automated PRs are discounted by the terms. | Pick 3–5 projects you rely on (e.g. Unity netcode, Godot C#, MonoGame, a .NET testing library), fix real issues, follow their contribution rules | `https://github.com/search?q=is:pr+is:merged+author:charliebrock2004+-user:charliebrock2004` filtered to the last 12 months |
| 20+ unique external contributors with merged PRs to one repository, in 12 months | 0 external contributors. Tickwright has 10 scoped issues ready for newcomers (#7–#16) but is not yet public; all Veyrmarch PRs were by the owner's AI agents | 20 | The most plausible route for Tickwright, but only with real adoption. Agents and bots working for the owner are not external contributors. | Publish; maintain [good first issues](https://github.com/charliebrock2004/tickwright/blob/main/docs/community/contribution-opportunities.md); review fast; follow the [90-day plan](https://github.com/charliebrock2004/tickwright/blob/main/docs/community/90-day-plan.md) | The repository's contributor graph; merged PRs grouped by author, excluding the owner and bots |
| OpenSSF Criticality Score 0.4+ | Not computed. A new repository with no dependents and no contributors scores very low | Large | No, in the near term. The score rewards age, dependents and contributor diversity. | — | Run the `ossf/criticality_score` tool against the published repository |

## Ecosystem Impact track

This track is discretionary: there is no numeric threshold, and Anthropic judges whether the project matters to the wider ecosystem. A small new library with no users has no case today. A case would need evidence such as:

- games or tools in production that depend on Tickwright;
- citations in tutorials or talks;
- adoption by other open-source game projects.

Revisit after 6–12 months of genuine use.

## What would not help, and is not allowed

These would be discounted under the programme terms. They would also break the owner's own instructions, and could disqualify the application:

- buying stars;
- inflating downloads;
- splitting work into trivial PRs;
- using AI agents, bots or alternate accounts as "contributors";
- mass-messaging developers;
- claiming adoption without evidence.

Tickwright's governance files and the 90-day plan are written to avoid all of these.

## Honest path, in order

1. ~~Owner approves a licence~~ (Apache-2.0, done) and makes the Tickwright repository public (see [`TICKWRIGHT_RELEASE_READINESS.md`](TICKWRIGHT_RELEASE_READINESS.md)). This meets the OSI-project requirement.
2. The account turns 2 years old on **2028-08-01**. Do not apply before then, whatever the other numbers say.
3. Make Veyrmarch adopt Tickwright. That is honest first use, and it keeps the library tested against a real game.
4. Run the 90-day plan. Track external contributors and dependents monthly in the table below.
5. In parallel, contribute substantively to projects you already use. This is the only route that does not depend on Tickwright's popularity.
6. Apply only when one route's threshold is met, with links that let a reviewer check every number.

## Realistic milestones

These are targets for genuine adoption, not predictions. None of them makes the owner eligible before 2028-08-01.

| By | Milestone | Why it matters |
| --- | --- | --- |
| End of December 2026 | Repository public; four packages on nuget.org; Veyrmarch uses Tickwright for movement validation and stepping | Real first user; meets the OSI-project requirement |
| March 2027 (90 days) | Unity 6 verified; benchmarks published; first 3–5 outside contributors with merged PRs; first issues opened by people the owner does not know | Proof that strangers can use it and contribute |
| December 2027 | 10+ outside contributors with merged PRs; a handful of public repositories depending on the packages; 25+ substantive merged PRs by the owner into projects they use | Halfway to the realistic routes, measured honestly |
| August 2028 | Account reaches 2 years. Apply only if one route is met with checkable links: 20+ external contributors to Tickwright in the previous 12 months, or 100+ merged PRs into others' repositories in the previous 12 months | The earliest an honest application is possible |

Downloads (200,000 a month), dependents (500 repositories) and the OpenSSF score are unlikely routes for a niche library and should not be chased.

## Tracking table (update monthly, with links)

| Date | Account age | OSI repo public | Merged PRs to others' repos (12 mo) | External contributors to Tickwright (12 mo) | Dependent repos / packages | Monthly downloads |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-04 | 4 months (created 2026-08-01) | Apache-2.0, still private | unverified (search returned 0) | 0 | 0 / 0 | 0 (not yet published) |
