// The code from docs/getting-started.md. CI runs it, so the guide cannot drift from the library.
using System.Numerics;
using Tickwright;
using Tickwright.Authority;
using Tickwright.Networking;

// 1. Host the rules at a fixed 20 Hz.
var world = new World();
var host = new AuthorityHost<Move>(world, new TickRate(20));
host.Join("player-1");

// 2. Connect a client through the same contract a network transport would use.
using var client = new LoopbackEndpoint<Move, Vector3, string>(
    host, "player-1", protocolVersion: 1, buildSnapshot: (id, tick) => world.PositionOf(id));

// 3. Run two seconds of 60 fps frames. The client claims it walks 3 m/s along X,
//    and on its 30th send it tries to teleport 50 m ahead.
var sendClock = new SendClock(new TickRate(20));
var predicted = Vector3.Zero;
int sequence = 0;
for (int frame = 0; frame < 120; frame++)
{
    if (sendClock.Due(1 / 60.0))
    {
        // The server is the authority: if it disagrees by more than a step, snap back to it.
        if (Vector3.Distance(predicted, client.Latest) > 1.5f)
            predicted = client.Latest;
        predicted += new Vector3(3f / 20f, 0, 0);
        if (sequence + 1 == 30)
            predicted += new Vector3(50, 0, 0);
        client.Send(new IntentEnvelope<Move>(1, ++sequence, client.ServerTick, new Move(predicted)));
    }
    host.Advance(1 / 60.0);
}

Console.WriteLine($"Server tick: {client.ServerTick}");
Console.WriteLine($"Server says the player is at x = {client.Latest.X:0.00}");
Console.WriteLine($"Refused claims: {string.Join(", ", world.Refused)}");

// The rules. Only this class changes state.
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
            MovementValidator.Refill(ref budget, _limits);
            if (slot.Received)
            {
                var check = MovementValidator.Validate(ref budget, position, slot.Intent.Claim, _limits);
                if (!check.Accepted)
                    Refused.Add(check.Verdict);
                position = check.Position;
            }
            _bodies[slot.ParticipantId] = (position, budget);
        }
    }

    public Vector3 PositionOf(string id) => _bodies[id].Position;
}

// What the client asks for each tick: "I am here now."
readonly record struct Move(Vector3 Claim);
