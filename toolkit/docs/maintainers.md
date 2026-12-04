# Maintainer guide

## Reviewing pull requests

- Every behaviour change has a test. Bug fixes start with a failing test.
- No new dependencies in `src/` without discussion in an issue first. The libraries have none today and that is a feature.
- Library code must stay C# 9 / netstandard2.1 compatible (CI enforces it by building both targets).
- Anything touching `DeterministicRandom`, `StateHasher` or ordering in `IntentQueue` is a determinism change: it needs a changelog entry under "Breaking" even when signatures do not change.
- Public API needs XML docs (the build fails without them).
- Squash-merge with a message that says what changed for users.

## Triage

Label new issues within a week if possible: `bug`, `enhancement`, `docs`, `question`, plus `good first issue` or `help wanted` where appropriate. Close questions that are answered with a pointer to the docs page that now covers them (and improve the page if it did not).

## Security reports

Follow [SECURITY.md](../SECURITY.md). Do not discuss an unfixed vulnerability in a public issue.

## Becoming a maintainer

Contributors who have made several substantial, reviewed contributions and shown good judgement in reviews may be invited by the existing maintainers. Listing in `MAINTAINERS` (to be created when there is more than one) reflects real responsibility, not contribution count.
