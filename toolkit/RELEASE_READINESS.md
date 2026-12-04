# Release readiness: Tickwright 0.1.0-preview.1

Status on 2026-12-04: **ready for the owner's review; not released.** Nothing has been published:

- no public repository;
- no NuGet package;
- no GitHub release;
- no licence applied.

## Quality gates

| # | Gate | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Builds cleanly | Pass | `dotnet build -c Release` with warnings as errors and .NET analyzers on: 0 warnings, 0 errors |
| 2 | Tests pass | Pass | `dotnet test -c Release`: 117 passed, 0 failed |
| 3 | Coverage | Pass | 98.3% lines, 96.3% branches (coverlet + ReportGenerator) |
| 4 | Formatting and style | Pass | `dotnet format --verify-no-changes` |
| 5 | Examples prove their claims | Pass | QuickStart, BasicSimulation and MultiplayerExample each exit 0 only when their assertions hold |
| 6 | Packages valid | Pass | `dotnet pack -c Release -o artifacts`: 4 `.nupkg` + 4 `.snupkg`, package validation on; a fresh `dotnet new console` project installed from the folder and ran QuickStart |
| 7 | No vulnerable dependencies | Pass | `dotnet list package --vulnerable --include-transitive`: none. Libraries have zero package dependencies |
| 8 | Independence from Veyrmarch | Pass | No reference to `Veyr.`, `com.veyrmarch`, Supabase, Vercel or PeakSwift in the toolkit sources (checked in CI); no game assets, content or services |
| 9 | Documentation commands tested | Pass | Every command in README and getting-started was run from a clean copy of the tracked files |
| 10 | Licence and ownership cleared | **Blocked: owner decision** | See `LICENSE.proposed.md` and the approvals below |

Gates 1–9 were verified from a clean copy containing only the files Git tracks, on Linux with .NET SDK 8.0.134. The CI matrix also includes Windows and macOS; it is defined but has not run yet (see "Not verified").

## Status by category

**Completed and verified**

- The four libraries.
- 117 tests.
- The three examples.
- Documentation and guides.
- Governance files: README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, SUPPORT, CHANGELOG, ROADMAP.
- Issue and PR templates.
- Local packaging and local install.
- Coverage measurement.
- The audit and eligibility reports.

**Implemented but not verified**

- `.github/workflows/ci.yml`, `codeql.yml`, `release.yml` and `dependabot.yml`. They only run in the new repository.
- The Veyrmarch-side `.github/workflows/toolkit.yml`. It runs when this branch is pushed and a workflow run is triggered; check its result on GitHub.
- Windows and macOS builds.
- Unity 2021.2+/Unity 6 compatibility: designed for it, never opened in the editor.
- Mermaid diagrams: written, but not checked in GitHub's renderer.

**Proposed but not implemented**

- MIT licence (`LICENSE.proposed.md`).
- Benchmarks, recording serialisation and a Unity sample (ROADMAP).
- Veyrmarch adopting Tickwright.
- Veyrmarch security follow-ups (`OPEN_SOURCE_AUDIT.md` §4.2).
- `npm audit fix` in `web/`.
- A gitleaks scan.

**Blocked by permissions or decisions**

- Licence choice.
- Final name.
- Creating the public repository.
- NuGet publication.
- GitHub account-age check (not visible to this session).
- Trademark and name search.

## Proposed public structure

```
github.com/<owner>/tickwright          (new repository, created from toolkit/ only)
├── src/Tickwright.{Core,Authority,Networking,Diagnostics}
├── tests/   examples/   docs/
└── .github/ (CI, CodeQL, release, templates, dependabot)

nuget.org: Tickwright.Core, Tickwright.Authority, Tickwright.Networking, Tickwright.Diagnostics
           (0.1.0-preview.1, prerelease)
```

Create the repository from `toolkit/` alone, so no Veyrmarch history comes with it:

```bash
git subtree split --prefix=toolkit -b tickwright-export
# then push that branch to the new, empty repository as main
```

Never fork Veyrmarch to create it, and never copy anything listed in `OPEN_SOURCE_AUDIT.md` §6.

## Actions that need the owner's approval

Each step is irreversible or public. None has been taken.

1. **Licence.** Approve MIT (or choose Apache-2.0). Then rename `LICENSE.proposed.md` to `LICENSE` with the real copyright holder and year, add `<PackageLicenseExpression>` to `Directory.Build.props`, and update the README status note.
2. **Ownership confirmation.** Confirm that no one other than you, or agents working for you, wrote the code Tickwright derives from.
3. **Name.** Confirm "Tickwright". Optionally search for trademarks and check GitHub name availability.
4. **Repository.** Create `tickwright` under your account or an organisation. Choose its visibility: private first is the safe default. Push the subtree split.
5. **Placeholders.** Replace `OWNER` in `.github/ISSUE_TEMPLATE/config.yml` and any `<owner>` links.
6. **Repository settings.** Enable private vulnerability reporting, Discussions and branch protection on `main`. Create a protected `nuget` environment with required reviewers.
7. **NuGet.** Create a nuget.org account and an API key scoped to `Tickwright.*`, and store it as the `NUGET_API_KEY` secret in the `nuget` environment. Reserving the `Tickwright` ID prefix is optional.
8. **First release.** Run the `release` workflow with `publish=false` to get a draft and check its artefacts. Only then run it with `publish=true`.
9. **Make public.** Change the visibility, if the repository started private.

## Known limitations to state in the release notes

- Preview: the API may change before 1.0.
- Unity has not been verified in the editor.
- No performance benchmarks have been published.
- Replay determinism is guaranteed only for the same build and platform.
- Types are not thread-safe.
- `MovementValidator` only knows about blockers the server models.
