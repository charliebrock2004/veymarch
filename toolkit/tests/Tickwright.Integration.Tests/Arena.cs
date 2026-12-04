using System.Numerics;
using Tickwright.Authority;

namespace Tickwright.Integration.Tests;

/// <summary>What a test client sends: the position it predicted, plus a dash button.</summary>
public readonly record struct ArenaIntent(Vector3 Claim, bool Dash);

/// <summary>What a client may know: every body it can see.</summary>
public sealed record ArenaSnapshot(long Tick, IReadOnlyList<(string Id, Vector3 Position)> Bodies);

/// <summary>A minimal authoritative world built only from Tickwright parts.</summary>
public sealed class Arena : IAuthoritativeSimulation<ArenaIntent>
{
    sealed class Body
    {
        public Vector3 Position;
        public MovementBudget Budget;
        public int DashTicks;
        public readonly RewindBuffer<Vector3> History = new(8);
    }

    readonly SortedDictionary<string, Body> _bodies = new(StringComparer.Ordinal);
    readonly InterestFilter _interest = new(40f);

    public MovementLimits Limits { get; } = new();
    public BlockerSet Walls { get; } = new();
    public BoundedEventLog<(long Tick, string Id, MoveVerdict Verdict)> Refusals { get; } = new();

    public void OnJoin(string participantId) => _bodies[participantId] = new Body();

    public void OnLeave(string participantId) => _bodies.Remove(participantId);

    public void Step(long tick, IReadOnlyList<ParticipantIntent<ArenaIntent>> intents)
    {
        foreach (var slot in intents)
        {
            var body = _bodies[slot.ParticipantId];
            if (slot.Received && slot.Intent.Dash && body.DashTicks == 0)
                body.DashTicks = 4;
            MovementValidator.Refill(ref body.Budget, Limits, bursting: body.DashTicks > 0);
            if (body.DashTicks > 0)
                body.DashTicks--;
            if (slot.Received)
            {
                var check = MovementValidator.Validate(ref body.Budget, body.Position, slot.Intent.Claim, Limits, Walls);
                body.Position = check.Position;
                if (!check.Accepted)
                    Refusals.Add((tick, slot.ParticipantId, check.Verdict));
            }
            body.History.Record(tick, body.Position);
        }
    }

    public Vector3 PositionOf(string id) => _bodies[id].Position;

    public bool PositionAt(string id, long tick, out Vector3 position) => _bodies[id].History.TryGet(tick, out position);

    public ArenaSnapshot SnapshotFor(string viewer, long tick)
    {
        var seen = new List<(string, Vector3)>();
        var from = _bodies.TryGetValue(viewer, out var me) ? me.Position : Vector3.Zero;
        _interest.Select(from, _bodies.Select(b => (b.Key, b.Value.Position)), b => b.Item2, seen, b => b.Item1 == viewer);
        return new ArenaSnapshot(tick, seen);
    }

    public ulong Hash()
    {
        var hasher = new StateHasher();
        foreach (var pair in _bodies)
        {
            hasher.Add(pair.Key).Add(pair.Value.Position.X).Add(pair.Value.Position.Y).Add(pair.Value.Position.Z)
                  .Add(pair.Value.Budget.Bank).Add(pair.Value.Budget.Ascent).Add(pair.Value.DashTicks);
        }
        return hasher.Value;
    }
}
