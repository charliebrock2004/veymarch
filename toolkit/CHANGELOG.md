# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0-preview.1] - not yet released

First preview, extracted from the Veyrmarch game's engine-independent simulation layer and generalised.

### Added

- `Tickwright.Core`: `TickRate`, `FixedStepper`, `DeterministicRandom`, `Scatter.JitteredGrid`, `BoundedEventLog<T>`, `StateHasher`.
- `Tickwright.Authority`: `AuthorityHost<TIntent>`, `IAuthoritativeSimulation<TIntent>`, `IntentQueue<TIntent>`, `MovementValidator` with `MovementLimits`/`MovementBudget`/`MoveVerdict`, `BlockerSet`/`RectBlocker`/`IMovementBlocker`, `RewindBuffer<T>`, `InterestFilter`.
- `Tickwright.Networking`: `IntentEnvelope<T>`, `ISimEndpoint<,,>`, `LoopbackEndpoint<,,>`, `SendClock`, `Reconciler`, `SnapshotBuffer<T>`, `SimulatedLink<T>`.
- `Tickwright.Diagnostics`: `RollingTimings`, `TimingHistogram`, `RecordingSimulation<T>`, `ReplayVerifier`.
- Examples: QuickStart, BasicSimulation, MultiplayerExample.
- 117 tests; documentation; CI.
