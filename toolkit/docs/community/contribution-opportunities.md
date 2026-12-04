# Contribution opportunities

Each item is real, scoped work. When the public repository opens, these become issues with acceptance criteria. Size: S (an evening), M (a weekend), L (a few weekends).

## Good first issues

| Item | Size | Notes |
| --- | --- | --- |
| Add `IntentQueue` tests for a participant leaving and rejoining in the same tick | S | Behaviour is defined; the test is missing |
| `StateHasher.Add(Vector3)` and `Add(Quaternion)` convenience overloads, with tests | S | Must hash components in a documented order |
| `RewindBuffer.TryGetNearest(tick)` for callers that accept the closest recorded tick | S | Must still refuse ticks outside the window |
| `SnapshotBuffer` helper that interpolates `Vector3` directly | S | |
| XML doc examples (`<example>`) on the five most-used types | S | |
| Spelling and clarity pass on the guides | S | |

## Help wanted

| Item | Size | Notes |
| --- | --- | --- |
| Unity 6 sample project with IL2CPP verification | M | Report exact versions; fix anything stripped |
| Godot 4 (C#) sample | M | |
| MonoGame sample: two windows, one process, loopback endpoint | M | |
| BenchmarkDotNet suite for `IntentQueue`, `MovementValidator`, `FixedStepper`, `StateHasher` | M | Include allocation measurements |
| Serialise `RecordingSimulation` sessions to a compact binary file and load them back | M | Format versioned; generic over an intent serializer |
| `IMovementBlocker` implementations: circles, polygons, a tile grid | M | Same "start inside may leave" rule |
| Intent rate limiting / flood protection for servers | M | Document the threat model |
| DocFX site published to GitHub Pages | M | |

## Larger pieces

| Item | Size | Notes |
| --- | --- | --- |
| Reference UDP transport implementing `ISimEndpoint`, as a separate package | L | Connection binding, protocol handshake, sequence checks |
| LiteNetLib (or other transport) adapter package | L | Maintained by someone who uses that transport |
| Fixed-point number type for cross-platform lockstep | L | Needs a thorough test suite |
| Rollback helpers: snapshot/restore around a simulation | L | Design discussion first |
