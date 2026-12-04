# Roadmap

Priorities, not promises. Items move when someone needs them; tell us in an issue.

## 0.1 (preview, now)

Everything in the [changelog](CHANGELOG.md): stepping, authority host, movement validation, lag-compensation buffer, interest filtering, loopback endpoint, reconciliation, interpolation, simulated network, replay verification.

## 0.2: proving it in real engines

- Verified Unity sample (editor and IL2CPP player build) with conversion helpers in a separate `Tickwright.Unity` package.
- Godot 4 (C#) sample.
- BenchmarkDotNet suite for per-tick paths, with results published in the docs; allocation tests in CI.
- Recording serialisation (save a session to a file, replay it in a test).
- Generated HTML API reference (DocFX) published with GitHub Pages.

## 0.3: networking adapters

- A reference UDP adapter (separate package) implementing `ISimEndpoint` over a real socket, with a dedicated-server example.
- Adapter samples for popular transports (for example LiteNetLib) contributed by people who use them.
- Snapshot delta compression helpers.

## Later, on demand

- Fixed-point maths type for cross-platform lockstep.
- Rollback helpers (state snapshot/restore around `IAuthoritativeSimulation`).
- Rate limiting and flood protection for intent queues.
- Visual inspection tooling: a timeline of ticks, intents and divergences.

## 1.0

A stable API, package validation against the 1.0 baseline, and at least one real game using it in production.
