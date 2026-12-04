# Tickwright: launch status

Updated 2026-12-04.

| | Status |
| --- | --- |
| Repository | https://github.com/charliebrock2004/tickwright: **public**, Apache-2.0 (licence detected by GitHub) |
| Documentation site | https://tickwright-docs.vercel.app: **live**, checked from outside with no login |
| CI | Passing on `main` (Linux, Windows, macOS; quality; documentation site); CodeQL passing |
| GitHub release | `v0.1.0-preview.1` tag created by the release workflow; release exists as a **draft** with 8 validated files |
| NuGet | **Not published.** All four package IDs are still unclaimed. Blocked on your nuget.org setup (step 7 below) |

## Done and verified

- **Repository:** public; 10 genuine starter issues (#7–#16); issue, PR and Discussions templates; area labels; README with CI badge and a link to the site.
- **Licence:** canonical Apache-2.0 `LICENSE` and `NOTICE`. Package metadata is checked by `scripts/validate-packages.sh` in CI and in the release workflow.
- **History:** every commit was scanned for credentials and private material. Nothing was found: no keys, no Veyrmarch, Supabase or PeakSwift references, no personal email.
- **CI** (`ci.yml`, read-only token):
  - 117 tests on three operating systems;
  - four example programs, including `DocSnippets`, which checks every code sample on the site;
  - pack and package validation;
  - formatting and vulnerable-package audit;
  - secret and content scan;
  - actionlint and shellcheck;
  - a documentation job that:
    - fails if the generated API reference is stale or any public member is undocumented;
    - audits production npm dependencies;
    - builds the site and checks every internal link, anchor and code import.
- **Release workflow:**
  - The draft run succeeded and is idempotent (a second run reused the tag and the draft).
  - The publish run stopped safely at its configuration check because `NUGET_USER` is not set. Nothing was pushed.
- **Documentation site:**
  - 30 pages: home, features, getting started, installation, nine concept pages, Unity, compatibility, troubleshooting, four examples, the generated API reference, contributing, roadmap and community.
  - Local search, light and dark themes, copy buttons, and a sitemap.
  - Checked in a browser at desktop and 375 px mobile widths: no horizontal overflow and no console errors.
- **Vercel:**
  - New project `tickwright-docs` in the "Charlie Brock" team, linked to `charliebrock2004/tickwright`, root directory `website`.
  - No other project was touched, and nothing was bought: it uses the default `vercel.app` domain.
  - Production serves `main`; pull requests get preview deployments, which stay behind Vercel login.
  - Every Vercel build runs the same build, link and import check, so a broken site never deploys.
- **Veyrmarch:** its 134 tests still pass, and no game code was changed.

## Still blocked: your steps

This session reaches GitHub through a proxy that refuses repository settings, so these need you, signed in. Steps 1–6 take about 15 minutes.

1. **Discussions:** https://github.com/charliebrock2004/tickwright/settings → Features → tick **Discussions**. The site and README already link to it.
2. **Description and topics:** on the repository page, click ⚙ next to About.
   - Description: *Tickwright is an open-source .NET toolkit for server-authoritative multiplayer games and deterministic simulations.*
   - Website: `https://tickwright-docs.vercel.app`
   - Topics: `dotnet`, `csharp`, `multiplayer`, `game-development`, `simulation`, `server-authoritative`, `networking`, `game-engine`, `open-source`
3. **Security:** https://github.com/charliebrock2004/tickwright/settings/security_analysis. Enable:
   - Private vulnerability reporting
   - Dependabot alerts
   - Dependabot security updates
   - Secret scanning
   - Push protection
4. **Actions token:** https://github.com/charliebrock2004/tickwright/settings/actions, under Workflow permissions:
   - choose **Read repository contents and packages permissions**;
   - untick **Allow GitHub Actions to create and approve pull requests**.
5. **Protect `main`:** https://github.com/charliebrock2004/tickwright/settings/rules → New branch ruleset `main`, Active, targeting the default branch. Turn on:
   - Restrict deletions
   - Block force pushes
   - Require status checks to pass, with:
     - `build, test, examples, pack (ubuntu-latest)`
     - `build, test, examples, pack (windows-latest)`
     - `build, test, examples, pack (macos-latest)`
     - `format and dependency audit`
     - `documentation site`
     - `analyze`
   - Add Repository admin to the bypass list if you want to keep pushing urgent fixes directly.
6. **Release environment:** https://github.com/charliebrock2004/tickwright/settings/environments → open `nuget` (GitHub may have created it, unprotected, during the earlier publish attempt) or create it:
   - Required reviewers: yourself.
   - Deployment branches and tags: Selected → `main` and the tag pattern `v*`.
7. **NuGet Trusted Publishing** (your own nuget.org account; no API key):
   1. Sign in at https://www.nuget.org.
   2. Your user name → **Trusted Publishing** → Add, with:
      - Repository Owner `charliebrock2004`
      - Repository `tickwright`
      - Workflow File `release.yml`
      - Environment `nuget`
   3. https://github.com/charliebrock2004/tickwright/settings/variables/actions → New repository variable `NUGET_USER` = your nuget.org profile name (not your email).
8. **Publish:** https://github.com/charliebrock2004/tickwright/actions/workflows/release.yml → Run workflow on `main`:
   - tag `v0.1.0-preview.1`;
   - **publish ticked**;
   - approve the `nuget` deployment when asked.

   The workflow pushes the four packages, waits until nuget.org serves them, then publishes the GitHub release.
9. **Optional, Vercel:** in the `tickwright-docs` project settings, Deployment Checks can hold a production deployment until the GitHub CI checks pass. Turn it on and select `documentation site`.

After step 8, ask me to:
- install from nuget.org into a new project with an empty cache;
- check the four package pages;
- remove the "not on nuget.org yet" notes from the README and the site.

Until then, NuGet publication is **not** complete.
