# Tickwright: release status

Updated 2026-12-04. Repository: https://github.com/charliebrock2004/tickwright, currently **private**, with `main` at `2cd93cd` and CI passing.

## Done and verified

- **Apache-2.0:**
  - `LICENSE` is the canonical text.
  - `NOTICE` is included in every package.
  - `AUTHORS.md` describes one human owner, with AI assistants as tools.
  - Package metadata is checked automatically by `scripts/validate-packages.sh` in CI and in the release workflow.
- **Clean history:** all 6 commits were scanned with pattern searches, and the first 5 also with detect-secrets (the 6th only changes a doc page). They contain:
  - no credentials;
  - no Veyrmarch content, Supabase, Vercel or PeakSwift references;
  - no personal email;
  - no assets.
- **Test-only dependencies:** MIT or Apache-2.0, and not shipped in the packages. The four libraries have no third-party dependencies.
- **CI** runs on Linux, Windows and macOS:
  - build with warnings as errors;
  - 117 tests and the three examples;
  - packaging and package validation;
  - formatting;
  - vulnerable-package audit;
  - content and secret checks;
  - workflow and script linting (actionlint, shellcheck).
- **Hardening done today:**
  - fixed a CI check that had silently never failed;
  - pinned actions to commit SHAs where the SHA could be verified;
  - every workflow declares its own minimal permissions.
- **Release workflow:** reworked so it can be re-run safely:
  - it builds the tagged commit once a tag exists;
  - it creates the tag exactly once;
  - it updates the draft release instead of creating a duplicate;
  - it refuses a version that is already published;
  - it publishes to NuGet with Trusted Publishing;
  - it waits until nuget.org serves all four packages before publishing the GitHub release.
  - The workflow is linted but **has never run**; GitHub Actions only accepts that run from you.
- **Clean install:** fresh clone → pack → new project with an empty package cache → install → the multiplayer example runs correctly.
- **Veyrmarch:** its 134 tests still pass, and no game code was changed.
- **Community:**
  - 10 genuine issues (#7–#16: 6 good first issues, 4 help wanted), each with acceptance criteria;
  - area labels;
  - Discussions templates;
  - a README section on how the library works, with snippets compiled against the library.
- **NuGet:** `Tickwright.Core`, `.Authority`, `.Networking` and `.Diagnostics` are all still unclaimed on nuget.org.

## Why the rest is not done

This session can only reach GitHub through a proxy that refuses repository settings, environments, security features, tags, releases and starting workflow runs. No signed-in browser or computer of yours was available, and signing in with your credentials is not something I will do. nuget.org needs your own account. Nothing below was attempted another way.

## Your steps

Do them in this order; each one is a single settings page. Steps 1–7 take about 15 minutes.

1. **Make it public:** https://github.com/charliebrock2004/tickwright/settings, then:
   - Danger zone → Change visibility → **Public**.
   - On the same page, under Features, tick **Discussions**.
2. **Topics:** on the repository home page, click ⚙ next to About and add `gamedev`, `multiplayer`, `netcode`, `csharp`, `dotnet`, `unity`, `server-authoritative`, `fixed-timestep`, `game-networking`, `anti-cheat`.
3. **Security:** https://github.com/charliebrock2004/tickwright/settings/security_analysis. Enable:
   - Private vulnerability reporting
   - Dependabot alerts
   - Dependabot security updates
   - Secret scanning
   - Push protection
4. **Actions token:** https://github.com/charliebrock2004/tickwright/settings/actions, under Workflow permissions:
   - choose **Read repository contents and packages permissions**;
   - untick **Allow GitHub Actions to create and approve pull requests**.
5. **Protect `main`:** https://github.com/charliebrock2004/tickwright/settings/rules → New branch ruleset, named `main`, enforcement Active, target the default branch. Turn on:
   - Restrict deletions
   - Block force pushes
   - Require a pull request before merging, with 0 required approvals
   - Require status checks to pass, adding:
     - `build, test, examples, pack (ubuntu-latest)`
     - `build, test, examples, pack (windows-latest)`
     - `build, test, examples, pack (macos-latest)`
     - `format and dependency audit`
     - `analyze`
   - Add **Repository admin** to the bypass list, so you can still push an urgent fix.
6. **Release environment:** https://github.com/charliebrock2004/tickwright/settings/environments → New environment `nuget`:
   - Required reviewers: yourself.
   - Deployment branches and tags: Selected → `main`.
7. **NuGet Trusted Publishing** (your nuget.org account; no API key involved):
   1. Sign in at https://www.nuget.org, creating an account if you don't have one.
   2. Click your user name → **Trusted Publishing** → Add, with:
      - Repository Owner `charliebrock2004`
      - Repository `tickwright`
      - Workflow File `release.yml`
      - Environment `nuget`
      - Package scope: push new packages and new versions, glob `Tickwright.*`
   3. Then go to https://github.com/charliebrock2004/tickwright/settings/variables/actions → New repository variable: `NUGET_USER` = your nuget.org profile name, not your email address.
8. **Release:** https://github.com/charliebrock2004/tickwright/actions/workflows/release.yml → Run workflow on `main`.
   1. Run it with tag `v0.1.0-preview.1` and **publish unticked**. Check the draft release: it should have 8 files and the notes.
   2. Run it again with **publish ticked**, and approve the `nuget` deployment when asked. Within about 30 minutes the four packages appear on nuget.org and the GitHub release is published.

After step 8, start a session with `charliebrock2004/tickwright` attached and I will:
- install from nuget.org into a new project with an empty cache and run the examples against it;
- check the four package pages and every README link;
- update the README install line and add a NuGet badge;
- date the changelog entry.

Until then, NuGet publication is **not** complete.
