# Release process

Releases are made by a maintainer. Nothing is published automatically from a push.

1. Make sure `main` is green: build, tests, format, examples, package validation, vulnerability scan.
2. Update `CHANGELOG.md`: move "Unreleased" entries under the new version with today's date.
3. Set `VersionPrefix` and `VersionSuffix` in `Directory.Build.props` (empty suffix for a stable release).
4. Open a pull request titled `Release x.y.z`; merge after review.
5. Tag the merge commit `vx.y.z` and push the tag.
6. Run the **release** workflow manually (Actions → release → Run workflow) with the tag. It rebuilds, retests, packs and attaches the `.nupkg`/`.snupkg` files to a draft GitHub release. Publishing to NuGet requires the `NUGET_API_KEY` secret and the `publish` input set to `true`, and runs in the protected `nuget` environment, which requires a maintainer's approval.
7. Review the draft release notes and publish the GitHub release.
8. Once 1.0 is out, set `PackageValidationBaselineVersion` to the released version.

Use a NuGet API key scoped to the `Tickwright.*` package glob, with push rights only, and an expiry.
