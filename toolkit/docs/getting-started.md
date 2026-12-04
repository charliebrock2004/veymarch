# Getting started

This guide builds a working server-authoritative loop in about five minutes. The finished code is [`examples/QuickStart/Program.cs`](../examples/QuickStart/Program.cs); CI runs it on every change, so it always matches the library.

## 1. Create a project

```bash
dotnet new console -n MyGame
cd MyGame
dotnet add package Tickwright.Networking --prerelease
```

(Before the first NuGet release, install from a locally packed folder as described in the [README](../README.md#install), or add a project reference to `src/Tickwright.Networking`. The code below uses the implicit `using` directives of a new `dotnet new console` project.)

## 2. Decide what a client may say

A client never sends health, damage or items. It sends an **intent**: what the player is trying to do this tick. Here the intent is "I am at this position now", because the client moves its own character for instant feedback and the server checks the claim.

```csharp
readonly record struct Move(Vector3 Claim);
```

Use an immutable struct or record: intents are queued, merged and recorded.

## 3. Write the rules

The rules live in one class implementing `IAuthoritativeSimulation<TIntent>`. `Step` is the only place state changes. It receives one slot per participant, always in join order, including participants that sent nothing this tick (`slot.Received == false`).

```csharp
sealed class World : IAuthoritativeSimulation<Move>
{
    readonly Dictionary<string, (Vector3 Position, MovementBudget Budget)> _bodies = new();
    readonly MovementLimits _limits = new() { MaxSpeed = 7f };

    public List<MoveVerdict> Refused { get; } = new();

    public void OnJoin(string participantId) => _bodies[participantId] = (Vector3.Zero, default);
    public void OnLeave(string participantId) => _bodies.Remove(participantId);

    public void Step(long tick, IReadOnlyList<ParticipantIntent<Move>> intents)
    {
        foreach (var slot in intents)
        {
            var (position, budget) = _bodies[slot.ParticipantId];
            MovementValidator.Refill(ref budget, _limits);        // every tick, claim or not
            if (slot.Received)
            {
                var check = MovementValidator.Validate(ref budget, position, slot.Intent.Claim, _limits);
                if (!check.Accepted)
                    Refused.Add(check.Verdict);
                position = check.Position;                        // the claim, or where it was
            }
            _bodies[slot.ParticipantId] = (position, budget);
        }
    }

    public Vector3 PositionOf(string id) => _bodies[id].Position;
}
```

## 4. Host it and connect a client

```csharp
var world = new World();
var host = new AuthorityHost<Move>(world, new TickRate(20));
host.Join("player-1");

using var client = new LoopbackEndpoint<Move, Vector3, string>(
    host, "player-1", protocolVersion: 1, buildSnapshot: (id, tick) => world.PositionOf(id));
```

`LoopbackEndpoint` is the in-process implementation of `ISimEndpoint`. Your client code talks only to the interface, so swapping in a real network connection later changes one line. The snapshot here is just a position; in a real game it is whatever the player may see.

## 5. Run frames

```csharp
var sendClock = new SendClock(new TickRate(20));
var predicted = Vector3.Zero;
int sequence = 0;
for (int frame = 0; frame < 120; frame++)                         // two seconds at 60 fps
{
    if (sendClock.Due(1 / 60.0))                                  // about once per server tick
    {
        if (Vector3.Distance(predicted, client.Latest) > 1.5f)    // the server disagrees: snap back
            predicted = client.Latest;
        predicted += new Vector3(3f / 20f, 0, 0);                 // walk 3 m/s
        if (sequence + 1 == 30)
            predicted += new Vector3(50, 0, 0);                   // try to cheat once
        client.Send(new IntentEnvelope<Move>(1, ++sequence, client.ServerTick, new Move(predicted)));
    }
    host.Advance(1 / 60.0);                                       // runs whole 20 Hz ticks
}

Console.WriteLine($"Server tick: {client.ServerTick}");
Console.WriteLine($"Server says the player is at x = {client.Latest.X:0.00}");
Console.WriteLine($"Refused claims: {string.Join(", ", world.Refused)}");
```

## 6. Run it

```bash
dotnet run
```

```
Server tick: 40
Server says the player is at x = 5.85
Refused claims: Teleport
```

Two seconds at 20 Hz is 40 ticks. The teleport was refused, the client snapped back to the server's position, and the other 39 steps of 0.15 m were accepted.

## Where next

- [`MultiplayerExample`](../examples/MultiplayerExample/Program.cs): two clients over a lossy, laggy simulated network, a wall with a gate, and replay verification.
- [Architecture](architecture.md): how the pieces fit together.
- [Movement validation](guides/movement-validation.md): tuning `MovementLimits` for your game.
- [Determinism and replay](guides/determinism-and-replay.md): recording sessions and finding the tick where they diverge.
