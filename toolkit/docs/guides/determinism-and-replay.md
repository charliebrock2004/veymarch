# Guide: determinism and replay

A simulation is deterministic when the same starting state and the same inputs always produce the same result. That makes replays, rollback, bug reproduction and some anti-cheat designs possible, but it is easy to break by accident. Tickwright helps in two ways: it removes common sources of non-determinism, and it tells you precisely when and where determinism breaks.

## What Tickwright controls

- **Tick length.** Rules only ever see whole fixed ticks (`FixedStepper`, `AuthorityHost`).
- **Input order.** `IntentQueue` delivers intents in join order.
- **Randomness.** `DeterministicRandom` is seeded and integer-only. Store its `State` in your world state if you need to snapshot or roll back.

## What you control

- **Iteration order.** Do not iterate a `Dictionary` or `HashSet` to decide outcomes: their order is not specified. Use a `SortedDictionary`, a `List` in join order, or sort first.
- **Time and environment.** Never read `DateTime.Now`, `Stopwatch`, `Environment.TickCount` or thread timing inside `Step`.
- **Floating point.** The same .NET build on the same CPU architecture is normally reproducible. Different runtimes, JIT tiers, CPU architectures or compiler settings can differ in the last bit. For cross-platform lockstep, use fixed-point maths.
- **Threads.** Keep `Step` single-threaded, or make any parallel work order-independent.

## Recording and verifying

Wrap your simulation in a `RecordingSimulation` and give it a hash function:

```csharp
var world = new World();
var recorder = new RecordingSimulation<Move>(world, world.Hash);
var host = new AuthorityHost<Move>(recorder, new TickRate(20));
// ... play ...

var fresh = new World();                                          // same starting state
var report = ReplayVerifier.Verify(recorder.Ticks, fresh, fresh.Hash);
Console.WriteLine(report);   // "Replay matched over 600 ticks." or "Replay diverged at tick 157: ..."
```

A hash function folds every piece of state that matters into a `StateHasher`, in a fixed order:

```csharp
public ulong Hash()
{
    var hasher = new StateHasher();
    foreach (var (id, body) in _bodies)                 // a SortedDictionary: fixed order
        hasher.Add(id).Add(body.Position.X).Add(body.Position.Y).Add(body.Position.Z).Add(body.Health);
    return hasher.Value;
}
```

Floats are hashed bit-exactly (with NaN and -0 canonicalised), so the first tick where any value differs in any bit is the tick reported.

## Using it in tests

Put a determinism test next to your rules: record a scripted or randomly driven session with a fixed seed, replay it, and assert `report.Matched`. When the test fails, `DivergedAtTick` tells you where to start debugging. [`MultiplayerExample`](../../examples/MultiplayerExample/Program.cs) and [`ReplayTests`](../../tests/Tickwright.Diagnostics.Tests/DiagnosticsTests.cs) show the pattern.

## Limits

Recordings live in memory and are not yet serialisable to disk; that is on the [roadmap](../../ROADMAP.md). Intents are stored by value, so they must be immutable.
