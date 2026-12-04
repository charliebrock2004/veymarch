# Compatibility, versioning and migration

## Supported platforms

| Consumer | Status |
| --- | --- |
| .NET 8 (`net8.0` build) | Built and tested in CI |
| .NET Core 3.0+, .NET 5/6/7 | Through the `netstandard2.1` build; not tested separately in CI |
| .NET Framework (any version) | Not supported: .NET Framework does not implement .NET Standard 2.1 |
| Unity 2021.2+ / Unity 6 | `netstandard2.1` + C# 9 by design; not yet verified in an editor (see [Unity guide](guides/unity.md)) |
| Godot 4 (C#), MonoGame, Stride | Should work through `net8.0`; not yet verified |

Building from source needs the .NET 8 SDK.

## Versioning

Tickwright follows [Semantic Versioning](https://semver.org/). All four packages share one version number and are released together.

- `0.x` previews may change the public API between minor versions; every change is listed in [CHANGELOG.md](../CHANGELOG.md) with migration notes.
- From `1.0`, breaking changes only in major versions. Package validation (`EnablePackageValidation`) is enabled; once 1.0 ships, the baseline version is set so CI fails on accidental API breaks.
- Behaviour that affects determinism (for example the `DeterministicRandom` sequence) is treated as part of the public contract: changing it is a breaking change even if no signature changes.

## Migrating from Veyrmarch's simulation code

For code written against the original `Veyr.*` assemblies:

| Veyrmarch | Tickwright |
| --- | --- |
| `EmbeddedHost.Advance` | `FixedStepper.Advance` or `AuthorityHost.Advance` |
| `WorldSimulation.Submit` + `PlayerIntent.Merge` | `AuthorityHost.Submit` with an `IntentMerge` delegate |
| `Movement.RefillBank(body, tuning, scale)` | `MovementValidator.Refill(ref budget, limits, bursting, scale)` |
| `Movement.ValidateClaim(...)` returning `Reason` strings | `MovementValidator.Validate(...)` returning `MoveVerdict` (`"speed"` → `Speed`, etc.) |
| `MoveTuning.SpeedCapMetresPerSecond` / `DodgeMetresPerSecond` | `MovementLimits.MaxSpeed` / `BurstSpeed` |
| `WorldGeometry.AddBlocker(id, gateId, ...)` | `BlockerSet.Add(id, ..., isClosed: () => !GateOpen(gateId))` |
| `HurtboxHistory` | `RewindBuffer<(float X, float Z)>` |
| `Client.Core.Reconciler` (`IgnoreMetres`/`SnapMetres`) | `Networking.Reconciler` (`IgnoreDistance`/`SnapDistance`) |
| `FrameStats`, `FrameHistogram` | `RollingTimings`, `TimingHistogram` |
