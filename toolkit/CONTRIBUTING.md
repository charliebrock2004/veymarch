# Contributing to Tickwright

Thank you for helping. Tickwright aims to stay small, well tested and easy to read, and contributions of every size are welcome: a typo fix, a missing test, a new example, a transport adapter.

## Before you start

- For a bug fix or documentation change, open a pull request directly.
- For a new feature or public API change, open an issue first so we can agree on the shape before you invest time. Small, focused libraries are a goal: some good ideas belong in a separate package.
- Look for issues labelled `good first issue` or `help wanted`, and the list in [`docs/community/contribution-opportunities.md`](docs/community/contribution-opportunities.md).

## Development setup

You need the [.NET 8 SDK](https://dotnet.microsoft.com/download) (8.0.100 or newer). No other tools, accounts or services are required.

```bash
git clone <repository-url>
cd tickwright
dotnet build -c Release
dotnet test -c Release
```

## Checks your pull request must pass

CI runs these; run them locally first:

```bash
dotnet build -c Release                    # zero warnings: warnings are errors
dotnet test -c Release                     # all tests
dotnet format --verify-no-changes          # formatting and style (run `dotnet format` to fix)
dotnet run --project examples/QuickStart -c Release
dotnet run --project examples/BasicSimulation -c Release
dotnet run --project examples/MultiplayerExample -c Release
dotnet pack -c Release -o artifacts        # package validation
```

## Rules for library code (`src/`)

- **C# 9 and netstandard2.1.** The libraries must stay usable from Unity. No file-scoped namespaces, records with primary constructors in public API, `required`, or newer BCL APIs on the netstandard2.1 target. Building both targets catches most of this.
- **No new dependencies** without prior agreement.
- **Every public member has XML documentation.** The build fails otherwise.
- **Every behaviour has a test.** Bug fixes start with a failing test.
- **No hidden non-determinism**: no `Dictionary` iteration that affects results, no clocks, no `Random`, no threads inside per-tick paths.
- **Do not claim what is not tested.** If a doc says something is deterministic, fast or thread-safe, a test or benchmark must show it.

Tests and examples may use the latest C# version.

## Commit messages and pull requests

Write what changed and why, for a reader who was not there. Fill in the pull request template. Keep pull requests focused: one change per pull request is easier to review and to revert.

## Licensing of contributions

The project's licence has not yet been published (see [`LICENSE.proposed.md`](LICENSE.proposed.md)). External contributions will be accepted once the licence is in place; by submitting a contribution after that point you agree it is licensed under the project's licence. Only submit work you wrote yourself or have the right to submit.

## Conduct

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).
