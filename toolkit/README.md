# Tickwright

Small, engine-independent C# building blocks for **server-authoritative multiplayer games and fixed-step simulations**.

Tickwright gives you the parts most multiplayer projects end up writing by hand, tested and documented:

- a **fixed-timestep stepper** that turns uneven frame times into exact ticks, without the "spiral of death";
- an **authority host** that feeds player intents to your rules in a deterministic order;
- a **movement-claim validator** that lets clients predict their own movement while the server refuses speed hacks, teleports, fly hacks and walking through walls;
- a **lag-compensation rewind buffer**, **interest filtering**, **prediction reconciliation** and **snapshot interpolation**;
- a **deterministic fake network** (latency, jitter, loss) for tests;
- **record and replay verification** that reports the exact tick where two runs diverge.

It is not a game engine, a physics engine or a transport. It works alongside whichever of those you already use: Unity, Godot (C#), MonoGame, Stride, a console server, or plain tests.

> **Status: 0.1.0-preview.1, not yet published.** The API may change before 1.0. The project's licence is awaiting the owner's approval (see [`LICENSE.proposed.md`](LICENSE.proposed.md)); until a `LICENSE` file is present, no rights to use this code are granted.

## Packages

| Package | What it contains | Depends on |
| --- | --- | --- |
| `Tickwright.Core` | `TickRate`, `FixedStepper`, `DeterministicRandom`, `Scatter`, `BoundedEventLog<T>`, `StateHasher` | nothing |
| `Tickwright.Authority` | `AuthorityHost<TIntent>`, `IntentQueue<TIntent>`, `MovementValidator`, `BlockerSet`, `RewindBuffer<T>`, `InterestFilter` | Core |
| `Tickwright.Networking` | `IntentEnvelope<T>`, `ISimEndpoint<,,>`, `LoopbackEndpoint<,,>`, `SendClock`, `Reconciler`, `SnapshotBuffer<T>`, `SimulatedLink<T>` | Authority |
| `Tickwright.Diagnostics` | `RollingTimings`, `TimingHistogram`, `RecordingSimulation<T>`, `ReplayVerifier` | Authority |

Every package targets **.NET Standard 2.1** and **.NET 8**, is written in **C# 9**, the newest language version Unity accepts, so it is designed to work in Unity 2021.2 or newer including Unity 6 (not yet verified in an editor: see the [Unity guide](docs/guides/unity.md)), has no third-party dependencies, and ships XML documentation.

## Install

Once published to NuGet:

```bash
dotnet add package Tickwright.Networking --prerelease   # brings in Authority and Core
dotnet add package Tickwright.Diagnostics --prerelease  # optional: timings and replay checks
```

Until then, build the packages locally and install from the folder (verified with a fresh `dotnet new console` project):

```bash
# in a clone of this repository
dotnet pack -c Release -o artifacts

# in your project
dotnet add package Tickwright.Networking --prerelease --source /path/to/tickwright/artifacts
```

For Unity, see [`docs/guides/unity.md`](docs/guides/unity.md).

## Five-minute example

A server that accepts honest movement and refuses a teleport. Below is an excerpt; the complete program is [`examples/QuickStart`](examples/QuickStart/Program.cs), and CI runs it.

```csharp
var world = new World();                                       // your rules (below)
var host = new AuthorityHost<Move>(world, new TickRate(20));   // 20 Hz authority
host.Join("player-1");

using var client = new LoopbackEndpoint<Move, Vector3, string>(
    host, "player-1", protocolVersion: 1, buildSnapshot: (id, tick) => world.PositionOf(id));

client.Send(new IntentEnvelope<Move>(1, sequence: 1, client.ServerTick, new Move(new Vector3(0.15f, 0, 0))));
host.Advance(frameSeconds);                                    // call every frame
```

```csharp
sealed class World : IAuthoritativeSimulation<Move>
{
    readonly Dictionary<string, (Vector3 Position, MovementBudget Budget)> _bodies = new();
    readonly MovementLimits _limits = new() { MaxSpeed = 7f };

    public void OnJoin(string id) => _bodies[id] = (Vector3.Zero, default);
    public void OnLeave(string id) => _bodies.Remove(id);

    public void Step(long tick, IReadOnlyList<ParticipantIntent<Move>> intents)
    {
        foreach (var slot in intents)
        {
            var (position, budget) = _bodies[slot.ParticipantId];
            MovementValidator.Refill(ref budget, _limits);
            if (slot.Received)
                position = MovementValidator.Validate(ref budget, position, slot.Intent.Claim, _limits).Position;
            _bodies[slot.ParticipantId] = (position, budget);
        }
    }

    public Vector3 PositionOf(string id) => _bodies[id].Position;
}

readonly record struct Move(Vector3 Claim);
```

The full walkthrough is [`docs/getting-started.md`](docs/getting-started.md).

## Examples

| Example | Shows | Run |
| --- | --- | --- |
| [`QuickStart`](examples/QuickStart) | The code above, complete | `dotnet run --project examples/QuickStart` |
| [`BasicSimulation`](examples/BasicSimulation) | `FixedStepper` under irregular frame times; two runs with different frame timings end in the same state hash | `dotnet run --project examples/BasicSimulation` |
| [`MultiplayerExample`](examples/MultiplayerExample) | Two clients over an 80 ms, jittery, lossy simulated network; an honest player is never refused, a speed-hacking wall-clipper is held to the rules; the session is recorded and replayed bit for bit | `dotnet run --project examples/MultiplayerExample` |

Each example exits with code 0 only when its claims hold.

## What is (and is not) guaranteed

Every claim below is backed by tests in [`tests/`](tests).

- **Deterministic ordering.** `IntentQueue` and `AuthorityHost` hand intents to your simulation in join order, never arrival or hash order.
- **Deterministic random numbers.** `DeterministicRandom` uses only 64-bit integer operations, so a seed produces the same sequence on every platform. The first values are pinned by a test.
- **Replay determinism, same build and platform.** `ReplayVerifier` confirms a recorded session replays to identical state hashes. Tickwright cannot make *your* floating-point maths identical across different CPUs, runtimes or compiler settings; if you need cross-platform lockstep, use fixed-point maths in your simulation. The verifier is the tool for finding out.
- **Not thread-safe.** Each type is meant to be used from the thread that owns the simulation. No locking is done.
- **Performance.** No benchmarks are published yet; per-tick paths avoid allocation where noted in the XML docs. Benchmarks are on the [roadmap](ROADMAP.md).
- **Security scope.** `MovementValidator` stops speed, teleport, fly and wall-clip cheats against walls the server knows about. It trusts the client's collision with geometry the server does not model. `StateHasher` and `DeterministicRandom` are not cryptographic.

## Documentation

- [Getting started](docs/getting-started.md)
- [Architecture](docs/architecture.md), with diagrams
- Guides: [movement validation](docs/guides/movement-validation.md), [determinism and replay](docs/guides/determinism-and-replay.md), [bring your own transport](docs/guides/networking.md), [Unity](docs/guides/unity.md)
- [API reference](docs/api-reference.md)
- [Testing](docs/testing.md) · [Troubleshooting](docs/troubleshooting.md) · [Compatibility and migration](docs/compatibility.md)

## Building from source

Requires the .NET 8 SDK (8.0.100 or newer).

```bash
dotnet build -c Release                 # warnings are errors
dotnet test -c Release                  # unit and integration tests
dotnet format --verify-no-changes       # formatting and style
dotnet pack -c Release -o artifacts     # NuGet packages, with package validation
```

## Contributing

Contributions are welcome: see [`CONTRIBUTING.md`](CONTRIBUTING.md), the [roadmap](ROADMAP.md) and issues labelled `good first issue`. Please read the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [`SECURITY.md`](SECURITY.md).

## Origin

Tickwright was extracted from the engine-independent simulation layer of *Veyrmarch*, a multiplayer fantasy RPG, and generalised: no game content, assets or services from that project are included or required.
