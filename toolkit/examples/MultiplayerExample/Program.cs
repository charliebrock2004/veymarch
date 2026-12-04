// MultiplayerExample: a server-authoritative session with two clients over a laggy network.
//
//   * The server runs a 20 Hz AuthorityHost. It never trusts positions: each claim goes through
//     MovementValidator, and a wall stands between x = 30 and x = 31 until its gate opens at tick 200
//     (ten seconds in).
//   * "alice" plays honestly: she predicts her own movement at walking speed and stops at the wall
//     until the gate opens.
//   * "mallory" runs a speed hack (three times walking speed) and walks straight through the wall.
//   * Both connect through SimulatedLink: 80 ms latency, 30 ms jitter, 2% packet loss, seeded so
//     every run is identical.
//   * The session is recorded and replayed into a fresh server to prove it is deterministic.
//
// Exit code 0 means every expectation held.
using System.Numerics;
using Tickwright;
using Tickwright.Authority;
using Tickwright.Diagnostics;
using Tickwright.Networking;

const int Ticks = 600;
var rate = new TickRate(20);
var network = new LinkConditions { Latency = 0.08, Jitter = 0.03, Loss = 0.02f, Ordered = true };

var world = new World();
var recorder = new RecordingSimulation<Move>(world, world.Hash);
var host = new AuthorityHost<Move>(recorder, rate);

var players = new[]
{
    new Client("alice", walkSpeed: 4.0f, respectsWalls: true, network, seed: 10),
    new Client("mallory", walkSpeed: 12.0f, respectsWalls: false, network, seed: 20),
};
foreach (var player in players)
    host.Join(player.Id);

for (int tick = 0; tick < Ticks; tick++)
{
    double now = tick * rate.TickSeconds;
    foreach (var player in players)
        player.PredictAndSend(now, tick, rate, gateOpen: world.GateOpen); // a real client learns this from a snapshot

    foreach (var player in players)
    {
        foreach (var envelope in player.ServerReceive(now))
            host.Submit(player.Id, envelope.Intent);
    }

    host.StepOnce();

    foreach (var player in players)
        player.SendSnapshot(world.PositionOf(player.Id), player.LastAcceptedSequence, now);
    foreach (var player in players)
        player.Reconcile(now);
}

Console.WriteLine($"Session: {Ticks} ticks at {rate}, 80 ms latency, 30 ms jitter, 2% loss");
foreach (var player in players)
{
    var refusals = world.Refusals.Where(r => r.Id == player.Id).GroupBy(r => r.Verdict)
        .Select(g => $"{g.Key} x{g.Count()}").DefaultIfEmpty("none");
    Console.WriteLine($"  {player.Id,-8} server x = {world.PositionOf(player.Id).X,6:0.00} m, snapped back {player.Snaps,3} times, refusals: {string.Join(", ", refusals)}");
}

var fresh = new World();
var report = ReplayVerifier.Verify(recorder.Ticks, fresh, fresh.Hash);
Console.WriteLine("  " + report);

bool ok = report.Matched
    && !world.Refusals.Any(r => r.Id == "alice")
    && world.Refusals.Any(r => r.Id == "mallory" && r.Verdict == MoveVerdict.Speed)
    && world.Refusals.Any(r => r.Id == "mallory" && r.Verdict == MoveVerdict.Blocked)
    && world.PositionOf("mallory").X <= world.PositionOf("alice").X + 40f;
Console.WriteLine(ok ? "OK: the honest player was never refused; the cheater was held to the rules." : "FAIL");
return ok ? 0 : 1;

/// <summary>Protocol version shared by client and server builds.</summary>
static class Wire
{
    public const int Protocol = 1;
}

/// <summary>The intent: where the client says it is now.</summary>
readonly record struct Move(Vector3 Claim);

/// <summary>The authoritative world. Only this class changes positions.</summary>
sealed class World : IAuthoritativeSimulation<Move>
{
    readonly SortedDictionary<string, (Vector3 Position, MovementBudget Budget)> _bodies = new(StringComparer.Ordinal);
    readonly MovementLimits _limits = new() { MaxSpeed = 7f };
    readonly BlockerSet _walls = new();

    public World() => _walls.Add("gate", 30f, -50f, 31f, 50f, isClosed: () => !GateOpen);

    /// <summary>The gate opens at tick 200. Derived from the tick, so a replay agrees with the original run.</summary>
    public bool GateOpen { get; private set; }

    public List<(long Tick, string Id, MoveVerdict Verdict)> Refusals { get; } = new();

    public void OnJoin(string participantId) => _bodies[participantId] = (Vector3.Zero, default);

    public void OnLeave(string participantId) => _bodies.Remove(participantId);

    public void Step(long tick, IReadOnlyList<ParticipantIntent<Move>> intents)
    {
        GateOpen = tick >= 200;
        foreach (var slot in intents)
        {
            var (position, budget) = _bodies[slot.ParticipantId];
            MovementValidator.Refill(ref budget, _limits);
            if (slot.Received)
            {
                var check = MovementValidator.Validate(ref budget, position, slot.Intent.Claim, _limits, _walls);
                position = check.Position;
                if (!check.Accepted)
                    Refusals.Add((tick, slot.ParticipantId, check.Verdict));
            }
            _bodies[slot.ParticipantId] = (position, budget);
        }
    }

    public Vector3 PositionOf(string id) => _bodies[id].Position;

    public ulong Hash()
    {
        var hasher = new StateHasher().Add(GateOpen);
        foreach (var (id, (position, budget)) in _bodies)
            hasher.Add(id).Add(position.X).Add(position.Y).Add(position.Z).Add(budget.Bank).Add(budget.Ascent);
        return hasher.Value;
    }
}

/// <summary>A client and its two network links. Prediction, sending and reconciliation live here.</summary>
sealed class Client
{
    readonly float _walkSpeed;
    readonly bool _respectsWalls;
    readonly SimulatedLink<IntentEnvelope<Move>> _up;
    readonly SimulatedLink<(Vector3 Position, int Applied)> _down;
    readonly Reconciler _reconciler = new();
    readonly List<IntentEnvelope<Move>> _received = new();
    readonly List<(Vector3, int)> _snapshots = new();
    Vector3 _predicted;
    int _sequence;

    public Client(string id, float walkSpeed, bool respectsWalls, LinkConditions network, ulong seed)
    {
        Id = id;
        _walkSpeed = walkSpeed;
        _respectsWalls = respectsWalls;
        _up = new SimulatedLink<IntentEnvelope<Move>>(network, seed);
        _down = new SimulatedLink<(Vector3, int)>(network, seed + 1);
    }

    public string Id { get; }

    /// <summary>Highest sequence the server accepted from this client (server-side bookkeeping).</summary>
    public int LastAcceptedSequence { get; private set; }

    public int Snaps { get; private set; }

    public void PredictAndSend(double now, long tick, TickRate rate, bool gateOpen)
    {
        var next = _predicted + new Vector3(_walkSpeed * rate.DeltaTime, 0, 0);
        if (_respectsWalls && !gateOpen && next.X > 29.6f)
            next.X = 29.6f;
        _predicted = next;
        _sequence++;
        _reconciler.Record(_sequence, _predicted);
        _up.Send(new IntentEnvelope<Move>(Wire.Protocol, _sequence, tick, new Move(_predicted)), now);
    }

    /// <summary>Server side: envelopes that arrived, minus stale or wrong-protocol ones.</summary>
    public IEnumerable<IntentEnvelope<Move>> ServerReceive(double now)
    {
        _received.Clear();
        _up.Receive(now, _received);
        foreach (var envelope in _received)
        {
            if (envelope.Protocol != Wire.Protocol || envelope.Sequence <= LastAcceptedSequence)
                continue;
            LastAcceptedSequence = envelope.Sequence;
            yield return envelope;
        }
    }

    public void SendSnapshot(Vector3 serverPosition, int applied, double now) => _down.Send((serverPosition, applied), now);

    public void Reconcile(double now)
    {
        _snapshots.Clear();
        _down.Receive(now, _snapshots);
        foreach (var (position, applied) in _snapshots)
        {
            var correction = _reconciler.Check(applied, position);
            if (correction.Kind == CorrectionKind.Snap)
            {
                Snaps++;
                _predicted = position;
            }
            else if (correction.Kind == CorrectionKind.Smooth)
            {
                _predicted += correction.Offset;
            }
        }
    }
}
