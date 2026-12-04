# Testing

```bash
dotnet test -c Release
```

| Project | Covers |
| --- | --- |
| `tests/Tickwright.Core.Tests` | Tick rates, stepping edge cases (float drift, hitches, NaN), pinned random sequence, scatter, event log, hashing |
| `tests/Tickwright.Authority.Tests` | Intent ordering and merging, host lifecycle, every movement verdict (speed hack, teleport, fly hack, jump arc, slopes, bursts, walls, gates), rewind buffer, interest filter |
| `tests/Tickwright.Networking.Tests` | Loopback endpoint rules (protocol, stale sequence, leave, dispose, event cap), send pacing, reconciliation, interpolation, simulated link determinism |
| `tests/Tickwright.Diagnostics.Tests` | Timing statistics, record and replay, divergence detection at the exact tick |
| `tests/Tickwright.Integration.Tests` | A full server with two networked clients over latency, jitter and loss; honest play is never refused, cheating is; sessions replay bit for bit |

## Coverage

```bash
dotnet test -c Release --collect:"XPlat Code Coverage" --results-directory coverage
dotnet tool install -g dotnet-reportgenerator-globaltool
reportgenerator -reports:"coverage/**/coverage.cobertura.xml" -targetdir:coverage/report -reporttypes:"Html;TextSummary"
```

At 0.1.0-preview.1: 117 tests, 98.3% line coverage and 96.3% branch coverage across the four libraries. CI publishes the summary on every run.

## Testing your own game with Tickwright

- Drive your `IAuthoritativeSimulation` directly with `AuthorityHost.StepOnce()`: no clocks, no flakiness.
- Use `SimulatedLink` with a fixed seed for network conditions.
- Add a replay test with `RecordingSimulation` and `ReplayVerifier` to keep your rules deterministic.
