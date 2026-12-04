# Tickwright release status and remaining steps

Updated 2026-12-04. Repository: https://github.com/charliebrock2004/tickwright (**private**).

## Done and verified

| Item | Evidence |
| --- | --- |
| Apache-2.0 applied | `LICENSE` (canonical text, SHA-256 `cfc7749b…3d30`), `NOTICE`, `AUTHORS.md`, `<PackageLicenseExpression>Apache-2.0</PackageLicenseExpression>`; the packed `.nuspec` shows `license type="expression">Apache-2.0` and includes `NOTICE` |
| Authorship documented | `AUTHORS.md`: one human owner and maintainer, AI assistants as tools; checked against GitHub's contributor list of the source repository |
| Separate repository, no Veyrmarch history | Created fresh from the toolkit files; 3 commits, all Tickwright |
| Content clean | Full-history scan of the new repository: no credentials, Supabase/Vercel/PeakSwift references, personal emails, assets or game content. CI repeats the check |
| CI runs green | `ci` on every push to `main`: build, 117 tests, examples and pack on **Linux, Windows and macOS**, plus format, vulnerable-package audit, content and licence checks |
| Dependency updates | Dependabot is active; its first five action updates passed CI and were applied |
| Install from a clean environment | Fresh `git clone` from GitHub → `dotnet pack` → new `dotnet new console` project with an empty package cache → `dotnet add package` from the packed folder → QuickStart runs correctly |

## Blocked in this session (exact reasons)

This session's GitHub access proxy refused each of these:

| Step | Response |
| --- | --- |
| Make the repository public, enable Discussions | `Repository settings writes are not permitted through this proxy` |
| Topics | `Write access to this GitHub API path is not permitted through this proxy` |
| Private vulnerability reporting | `Write access to this GitHub API path is not permitted` |
| Dependabot alerts, automated security fixes | `Access to this GitHub API path is not permitted` |
| `nuget` environment | `Access to this GitHub API path is not permitted` |
| Default Actions token permissions | `Access to this GitHub Actions path is not permitted` |
| Branch protection / rulesets | GitHub: needs a public repository (or GitHub Pro) |
| Push a tag, create a release | Tag push rejected (HTTP 403); `Creating, editing, or deleting releases is not permitted for this session type` |
| Run the release workflow | The dispatch was refused by this session's permission settings |

NuGet publication was **not** attempted. It needs a nuget.org account that only you can create, and the release gates require the repository to be public first: a package published now would link to a repository nobody can see, and a NuGet release cannot be deleted, only unlisted.

## Your steps, in order (about 20 minutes)

**1. Make it public.** Repository → Settings → General → Danger zone → Change visibility → Public. On the same page, tick **Discussions**.

**2. Security settings.** Settings → Advanced Security (Code security on some accounts). Turn on:
- private vulnerability reporting
- Dependabot alerts and Dependabot security updates
- secret scanning and push protection
- CodeQL is already configured as a workflow and starts running once the repository is public.

**3. Actions settings.** Settings → Actions → General → Workflow permissions:
- choose **Read repository contents and packages permissions**;
- untick "Allow GitHub Actions to create and approve pull requests".

**4. Branch protection.** Settings → Rules → Rulesets → New branch ruleset, target `main`:
- block force pushes and block deletion;
- require a pull request (0 approvals, since you are the only maintainer);
- require these status checks to pass:
  - `build, test, examples, pack (ubuntu-latest)`
  - `build, test, examples, pack (windows-latest)`
  - `build, test, examples, pack (macos-latest)`
  - `format and dependency audit`
  - `analyze`
- add yourself to the bypass list for emergencies.

**5. Protected `nuget` environment.** Settings → Environments → New environment `nuget`:
- **Required reviewers:** yourself.
- **Deployment branches:** `main` only.

**6. NuGet Trusted Publishing.** This method stores no API key anywhere.
1. Sign in at nuget.org (create an account if needed).
2. Go to your account → Trusted Publishing → Add policy.
3. Set owner `charliebrock2004`, repository `tickwright`, workflow file `release.yml`, environment `nuget`.
4. In GitHub: Settings → Secrets and variables → Actions → Variables → New repository variable: `NUGET_USER` = your nuget.org user name. This is a variable, not a secret.

**7. Release.** Actions → release → Run workflow on `main`:
1. Run it with tag `v0.1.0-preview.1` and `publish` **unticked**. Check the draft release and its 8 package files.
2. Run it again with `publish` **ticked**, and approve the `nuget` deployment when asked.
3. Publish the draft GitHub release.

**8. Ask me to finish.** Start a session with `charliebrock2004/tickwright` attached, then I will:
- install from nuget.org into a clean project;
- update the README install section to drop the "until then" text;
- add the NuGet badge;
- open the first good-first-issues from `docs/community/contribution-opportunities.md`.

## Known limitations for the release notes

These are already in `.github/RELEASE_NOTES.md`:
- the API may change before 1.0;
- Unity is not verified in an editor;
- no benchmarks yet;
- replay determinism holds only on the same build and platform;
- types are not thread-safe;
- `MovementValidator` only knows about blockers the server models.
