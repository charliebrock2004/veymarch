using System.Numerics;
using Tickwright.Authority;
using Tickwright.Diagnostics;
using Tickwright.Networking;

namespace Tickwright.Integration.Tests;

public class EndToEndTests
{
    const int Protocol = 1;

    /// <summary>
    /// Runs an authority and two networked clients over simulated links for a number of ticks.
    /// The honest client walks at walking speed; the cheater claims triple speed.
    /// </summary>
    static (Arena Arena, RecordingSimulation<ArenaIntent> Recorder, int HonestSnaps, int CheaterSnaps) Play(LinkConditions conditions, ulong seed, int ticks = 400)
    {
        var arena = new Arena();
        var recorder = new RecordingSimulation<ArenaIntent>(arena, arena.Hash);
        var rate = new TickRate(20);
        var host = new AuthorityHost<ArenaIntent>(recorder, rate, (older, newer) => newer with { Dash = older.Dash || newer.Dash });
        host.Join("honest");
        host.Join("cheater");

        var up = new Dictionary<string, SimulatedLink<IntentEnvelope<ArenaIntent>>>
        {
            ["honest"] = new(conditions, seed),
            ["cheater"] = new(conditions, seed + 1),
        };
        var down = new Dictionary<string, SimulatedLink<ArenaSnapshot>>
        {
            ["honest"] = new(conditions, seed + 2),
            ["cheater"] = new(conditions, seed + 3),
        };
        var lastSequence = new Dictionary<string, int> { ["honest"] = 0, ["cheater"] = 0 };
        var predicted = new Dictionary<string, Vector3> { ["honest"] = Vector3.Zero, ["cheater"] = Vector3.Zero };
        var speed = new Dictionary<string, float> { ["honest"] = 4f, ["cheater"] = 21f };
        var snaps = new Dictionary<string, int> { ["honest"] = 0, ["cheater"] = 0 };
        var reconcilers = new Dictionary<string, Reconciler> { ["honest"] = new(), ["cheater"] = new() };
        var sequenceOfTick = new Dictionary<string, Dictionary<long, int>> { ["honest"] = new(), ["cheater"] = new() };

        var inbox = new List<IntentEnvelope<ArenaIntent>>();
        var snapshots = new List<ArenaSnapshot>();
        int sequence = 0;
        for (int t = 0; t < ticks; t++)
        {
            double now = t * rate.TickSeconds;

            // Clients predict and send.
            foreach (var id in new[] { "honest", "cheater" })
            {
                predicted[id] += new Vector3(speed[id] * rate.DeltaTime, 0, 0);
                sequence++;
                reconcilers[id].Record(sequence, predicted[id]);
                up[id].Send(new IntentEnvelope<ArenaIntent>(Protocol, sequence, t, new ArenaIntent(predicted[id], false)), now);
            }

            // Server receives, refusing stale or replayed envelopes, then steps.
            foreach (var id in new[] { "honest", "cheater" })
            {
                inbox.Clear();
                up[id].Receive(now, inbox);
                foreach (var envelope in inbox)
                {
                    if (envelope.Protocol != Protocol || envelope.Sequence <= lastSequence[id])
                        continue;
                    lastSequence[id] = envelope.Sequence;
                    host.Submit(id, envelope.Intent);
                }
                sequenceOfTick[id][t] = lastSequence[id];
            }
            host.StepOnce();
            foreach (var id in new[] { "honest", "cheater" })
                down[id].Send(arena.SnapshotFor(id, t) with { }, now);

            // Clients reconcile against what the server says.
            foreach (var id in new[] { "honest", "cheater" })
            {
                snapshots.Clear();
                down[id].Receive(now, snapshots);
                foreach (var snapshot in snapshots)
                {
                    var me = snapshot.Bodies.Single(b => b.Id == id);
                    int applied = sequenceOfTick[id][snapshot.Tick];
                    var correction = reconcilers[id].Check(applied, me.Position);
                    if (correction.Kind == CorrectionKind.Snap)
                    {
                        snaps[id]++;
                        predicted[id] = me.Position;
                    }
                }
            }
        }
        return (arena, recorder, snaps["honest"], snaps["cheater"]);
    }

    [Fact]
    public void OnAPerfectLinkTheHonestClientIsNeverRefusedAndTheCheaterIsHeldToTheCap()
    {
        var (arena, _, honestSnaps, cheaterSnaps) = Play(LinkConditions.Perfect, 1);
        var refusals = arena.Refusals.Peek();
        Assert.DoesNotContain(refusals, r => r.Id == "honest");
        Assert.Contains(refusals, r => r.Id == "cheater" && r.Verdict == MoveVerdict.Speed);
        Assert.Equal(0, honestSnaps);
        Assert.True(cheaterSnaps > 0);
        float seconds = 400 * arena.Limits.Rate.DeltaTime;
        Assert.Equal(4f * seconds, arena.PositionOf("honest").X, 2);
        Assert.True(arena.PositionOf("cheater").X <= arena.Limits.MaxSpeed * seconds + arena.Limits.MaxSpeed * arena.Limits.BankSeconds + 0.2f);
    }

    [Fact]
    public void WithLatencyAndJitterTheHonestClientIsStillNeverRefused()
    {
        var conditions = new LinkConditions { Latency = 0.12, Jitter = 0.06, Ordered = true };
        var (arena, _, honestSnaps, _) = Play(conditions, 7);
        Assert.DoesNotContain(arena.Refusals.Peek(), r => r.Id == "honest");
        Assert.Equal(0, honestSnaps);
    }

    [Fact]
    public void WithPacketLossTheHonestClientCatchesUpFromItsBank()
    {
        var conditions = new LinkConditions { Latency = 0.05, Loss = 0.05f, Ordered = true };
        var (arena, _, _, _) = Play(conditions, 3);
        Assert.DoesNotContain(arena.Refusals.Peek(), r => r.Id == "honest");
    }

    [Fact]
    public void ANetworkedSessionReplaysBitForBit()
    {
        var conditions = new LinkConditions { Latency = 0.1, Jitter = 0.08, Loss = 0.1f, Ordered = false };
        var (_, recorder, _, _) = Play(conditions, 11);
        var fresh = new Arena();
        var report = ReplayVerifier.Verify(recorder.Ticks, fresh, fresh.Hash);
        Assert.True(report.Matched, report.ToString());
        Assert.Equal(400, report.TicksCompared);
    }

    [Fact]
    public void TheSameSeedProducesTheSameSessionTwice()
    {
        var conditions = new LinkConditions { Latency = 0.1, Jitter = 0.08, Loss = 0.1f, Ordered = false };
        var a = Play(conditions, 21).Recorder.Ticks.Select(t => t.Hash);
        var b = Play(conditions, 21).Recorder.Ticks.Select(t => t.Hash);
        Assert.Equal(a, b);
    }

    [Fact]
    public void LagCompensationFindsWhereABodyWasAndRefusesAncientTicks()
    {
        var (arena, _, _, _) = Play(LinkConditions.Perfect, 1, ticks: 50);
        Assert.True(arena.PositionAt("honest", 45, out var then));
        Assert.True(then.X < arena.PositionOf("honest").X);
        Assert.False(arena.PositionAt("honest", 10, out _));
    }

    [Fact]
    public void FarPlayersAreOutsideTheSnapshot()
    {
        // After 20 s the cheater (held near 7 m/s) is far ahead of the honest walker (4 m/s).
        var (arena, _, _, _) = Play(LinkConditions.Perfect, 1, ticks: 400);
        Assert.True(Vector3.Distance(arena.PositionOf("honest"), arena.PositionOf("cheater")) > 40f);
        var snapshot = arena.SnapshotFor("honest", 400);
        Assert.Equal(new[] { "honest" }, snapshot.Bodies.Select(b => b.Id));

        var (near, _, _, _) = Play(LinkConditions.Perfect, 1, ticks: 20);
        Assert.Equal(2, near.SnapshotFor("honest", 20).Bodies.Count);
    }

    [Fact]
    public void ALoopbackClientUsesTheSameContractOffline()
    {
        var arena = new Arena();
        var host = new AuthorityHost<ArenaIntent>(arena, new TickRate(20));
        host.Join("solo");
        using var endpoint = new LoopbackEndpoint<ArenaIntent, ArenaSnapshot, string>(host, "solo", Protocol, arena.SnapshotFor);
        var clock = new SendClock(host.Stepper.Rate);
        var position = Vector3.Zero;
        int sequence = 0;
        for (int frame = 0; frame < 120; frame++)
        {
            double dt = 1 / 60.0;
            if (clock.Due(dt))
            {
                position += new Vector3(0, 0, 3f * host.Stepper.Rate.DeltaTime);
                Assert.Equal(SendResult.Accepted, endpoint.Send(new IntentEnvelope<ArenaIntent>(Protocol, ++sequence, endpoint.ServerTick, new ArenaIntent(position, false))));
            }
            host.Advance(dt);
        }
        Assert.Equal(40, endpoint.ServerTick);
        Assert.Equal(arena.PositionOf("solo"), endpoint.Latest.Bodies.Single().Position);
        Assert.True(endpoint.Latest.Bodies.Single().Position.Z > 5.5f);
    }
}
