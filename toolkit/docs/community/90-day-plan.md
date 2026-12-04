# 90-day community and adoption plan

**Goal:** real developers using Tickwright in real projects, and a handful of people contributing to it because it helps them. Every number reported anywhere must come from a public, checkable source (GitHub insights, NuGet statistics, the dependency graph).

**Ground rules.** No bought stars, no fake accounts, no artificial pull requests, no contribution swaps, no mass messaging, no claims of use without permission from the user. Disclose affiliation whenever posting about the project. Anthropic's programme terms (§2.1, §7) explicitly discount and disqualify manufactured activity, and it would destroy the project's credibility anyway.

## Before day 0 (owner decisions)

- Approve the licence (`LICENSE.proposed.md`), the name, and creation of a public `tickwright` repository.
- Decide whether the repository lives under the personal account or a new organisation (an organisation makes adding maintainers easier later).
- Turn on Discussions, private vulnerability reporting, branch protection on `main`, and the `nuget` environment with required reviewers.

## Days 1–30: make it easy to try

| Week | Work | Done when |
| --- | --- | --- |
| 1 | Publish repository and `0.1.0-preview.1` to NuGet after approval. Create 10–15 well-scoped issues from [contribution opportunities](contribution-opportunities.md), labelled `good first issue` / `help wanted`, each with acceptance criteria. | A stranger can go from README to running example in under five minutes (ask two people who have never seen it to try, and fix what slowed them down). |
| 2 | Verify in Unity 6 (editor + one IL2CPP build) and publish the sample. | Unity guide says "verified" with the exact versions. |
| 3 | First technical article: "Letting clients predict movement without trusting them" (the movement-claim model, with the test cases as evidence). Post once each to the project's own blog/dev.to, r/gamedev's appropriate thread, r/csharp, and the .NET and game-dev Discords' showcase channels, following each community's self-promotion rules. | Article published; questions answered within a day. |
| 4 | BenchmarkDotNet suite and published numbers. | Performance claims in docs link to reproducible benchmarks. |

## Days 31–60: make it useful in more places

- Godot 4 C# sample; MonoGame sample.
- Second article: "Finding the tick where your simulation diverged" (record/replay).
- Reference UDP adapter as a separate package, with a headless dedicated-server example.
- Reach out individually (not in bulk) to authors of open-source C# multiplayer games or transports where Tickwright solves a problem visible in their issue tracker, offering a pull request or help, not asking for stars.
- Answer relevant questions on forums when Tickwright genuinely fits, with disclosure.

## Days 61–90: make contributing rewarding

- Monthly "office hours" thread in Discussions.
- Review every external pull request within 72 hours; thank contributors in release notes by name.
- Invite one or two repeat contributors to help triage.
- `0.2.0` release with community contributions; retrospective post on what changed and who helped.
- Submit a talk proposal to a .NET or game-dev meetup (remote meetups count).

## Measures (all public)

| Measure | Source | Day-90 aim (realistic for a new library) |
| --- | --- | --- |
| Unique external contributors with merged PRs | GitHub insights | 3–8 |
| NuGet downloads | nuget.org package page | low thousands at most |
| Dependent repositories | GitHub dependency graph | single digits to low tens |
| Open issues with first response within 3 days | GitHub search | over 90% |

These aims are honest for a new library and are **far below** the Claude for Open Source thresholds (500 dependent repositories, 200,000 monthly downloads, or 20 external contributors in 12 months). See [ANTHROPIC_ELIGIBILITY_REPORT.md](../../../ANTHROPIC_ELIGIBILITY_REPORT.md) in the Veyrmarch repository for the routes that are realistic.
