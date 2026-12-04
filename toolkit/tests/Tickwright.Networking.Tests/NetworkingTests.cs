using System.Numerics;
using Tickwright.Authority;

namespace Tickwright.Networking.Tests;

public class LoopbackEndpointTests
{
    const int Protocol = 3;

    sealed class Tally : IAuthoritativeSimulation<int>
    {
        public readonly Dictionary<string, int> Totals = new();

        public void OnJoin(string participantId) => Totals[participantId] = 0;

        public void OnLeave(string participantId) => Totals.Remove(participantId);

        public void Step(long tick, IReadOnlyList<ParticipantIntent<int>> intents)
        {
            foreach (var slot in intents)
                Totals[slot.ParticipantId] += slot.Intent;
        }
    }

    static (AuthorityHost<int> Host, Tally Sim, LoopbackEndpoint<int, (long Tick, int Total), string> Endpoint) Setup()
    {
        var sim = new Tally();
        var host = new AuthorityHost<int>(sim, new TickRate(20));
        host.Join("me");
        host.Join("other");
        var endpoint = new LoopbackEndpoint<int, (long, int), string>(host, "me", Protocol, (id, tick) => (tick, sim.Totals.TryGetValue(id, out var t) ? t : -1));
        return (host, sim, endpoint);
    }

    [Fact]
    public void AnIntentMovesOnlyTheBoundParticipantAndTheSnapshotFollows()
    {
        var (host, sim, endpoint) = Setup();
        Assert.Equal((0L, 0), endpoint.Latest);
        Assert.Equal(SendResult.Accepted, endpoint.Send(new IntentEnvelope<int>(Protocol, 1, 0, 5)));
        host.StepOnce();
        Assert.Equal(5, sim.Totals["me"]);
        Assert.Equal(0, sim.Totals["other"]);
        Assert.Equal((1L, 5), endpoint.Latest);
        Assert.Equal(1, endpoint.ServerTick);
        Assert.Equal(1, endpoint.LastAcceptedSequence);
        Assert.Equal("me", endpoint.ParticipantId);
    }

    [Fact]
    public void AWrongProtocolIsRefused()
    {
        var (host, sim, endpoint) = Setup();
        Assert.Equal(SendResult.ProtocolMismatch, endpoint.Send(new IntentEnvelope<int>(Protocol + 1, 1, 0, 5)));
        host.StepOnce();
        Assert.Equal(0, sim.Totals["me"]);
    }

    [Fact]
    public void ADuplicateOrReplayedSequenceIsRefused()
    {
        var (_, _, endpoint) = Setup();
        Assert.Equal(SendResult.Accepted, endpoint.Send(new IntentEnvelope<int>(Protocol, 4, 0, 1)));
        Assert.Equal(SendResult.StaleSequence, endpoint.Send(new IntentEnvelope<int>(Protocol, 4, 0, 1)));
        Assert.Equal(SendResult.StaleSequence, endpoint.Send(new IntentEnvelope<int>(Protocol, 2, 0, 1)));
        Assert.Equal(SendResult.Accepted, endpoint.Send(new IntentEnvelope<int>(Protocol, 5, 0, 1)));
    }

    [Fact]
    public void AParticipantThatLeftCannotSend()
    {
        var (host, _, endpoint) = Setup();
        host.Leave("me");
        Assert.Equal(SendResult.NotJoined, endpoint.Send(new IntentEnvelope<int>(Protocol, 1, 0, 1)));
    }

    [Fact]
    public void EventsReachTheClientOnceAndOverflowIsCounted()
    {
        var sim = new Tally();
        var host = new AuthorityHost<int>(sim, new TickRate(20));
        host.Join("me");
        using var endpoint = new LoopbackEndpoint<int, long, string>(host, "me", Protocol, (_, t) => t, eventCapacity: 2);
        endpoint.Deliver("a");
        endpoint.Deliver("b");
        endpoint.Deliver("c");
        var into = new List<string>();
        endpoint.DrainEvents(into);
        endpoint.DrainEvents(into);
        Assert.Equal(new[] { "a", "b" }, into);
        Assert.Equal(1, endpoint.DroppedEvents);
    }

    [Fact]
    public void ADisposedEndpointStopsUpdatingAndRefusesSends()
    {
        var (host, _, endpoint) = Setup();
        endpoint.Dispose();
        endpoint.Dispose();
        host.StepOnce();
        Assert.Equal(0, endpoint.ServerTick);
        Assert.Equal(SendResult.NotJoined, endpoint.Send(new IntentEnvelope<int>(Protocol, 1, 0, 1)));
    }

    [Fact]
    public void AnEndpointNeedsAJoinedParticipant()
    {
        var host = new AuthorityHost<int>(new Tally(), new TickRate(20));
        Assert.Throws<ArgumentException>(() => new LoopbackEndpoint<int, long, string>(host, "nobody", 1, (_, t) => t));
        Assert.Throws<ArgumentException>(() => new LoopbackEndpoint<int, long, string>(host, "", 1, (_, t) => t));
        Assert.Throws<ArgumentNullException>(() => new LoopbackEndpoint<int, long, string>(null!, "x", 1, (_, t) => t));
        Assert.Throws<ArgumentNullException>(() => new LoopbackEndpoint<int, long, string>(host, "x", 1, null!));
    }
}

public class SendClockTests
{
    [Fact]
    public void SendsOncePerTickAtAnyFrameRate()
    {
        foreach (double fps in new[] { 30.0, 60.0, 144.0 })
        {
            var clock = new SendClock(new TickRate(20));
            int sends = 0;
            for (int i = 0; i < (int)(fps * 10); i++)
                sends += clock.Due(1 / fps) ? 1 : 0;
            Assert.InRange(sends, 199, 200);
        }
    }

    [Fact]
    public void AStallDoesNotFloodTheServer()
    {
        var clock = new SendClock(new TickRate(20));
        Assert.True(clock.Due(5.0));
        int burst = 0;
        while (clock.Due(0))
            burst++;
        Assert.True(burst <= 1);
        Assert.False(clock.Due(double.NaN));
        Assert.Equal(new TickRate(20), clock.Rate);
    }
}

public class ReconcilerTests
{
    [Fact]
    public void ASmallGapIsIgnoredAMediumOneSmoothedALargeOneSnapped()
    {
        var reconciler = new Reconciler();
        reconciler.Record(1, new Vector3(1, 0, 0));
        reconciler.Record(2, new Vector3(2, 0, 0));
        reconciler.Record(3, new Vector3(3, 0, 0));
        Assert.Equal(CorrectionKind.None, reconciler.Check(1, new Vector3(1.01f, 0, 0)).Kind);
        var smooth = reconciler.Check(2, new Vector3(2.5f, 0, 0));
        Assert.Equal(CorrectionKind.Smooth, smooth.Kind);
        Assert.Equal(0.5f, smooth.Offset.X, 4);
        Assert.Equal(CorrectionKind.Snap, reconciler.Check(3, new Vector3(9, 0, 0)).Kind);
    }

    [Fact]
    public void EachSequenceIsCheckedOnceAndOldOnesAreIgnored()
    {
        var reconciler = new Reconciler();
        reconciler.Record(5, Vector3.Zero);
        reconciler.Record(6, Vector3.Zero);
        Assert.Equal(CorrectionKind.Snap, reconciler.Check(6, new Vector3(5, 0, 0)).Kind);
        Assert.Equal(CorrectionKind.None, reconciler.Check(6, new Vector3(5, 0, 0)).Kind);
        Assert.Equal(CorrectionKind.None, reconciler.Check(5, new Vector3(5, 0, 0)).Kind);
    }

    [Fact]
    public void ForgottenOrZeroSequencesAreNotCorrected()
    {
        var reconciler = new Reconciler(capacity: 2);
        reconciler.Record(1, Vector3.Zero);
        reconciler.Record(2, Vector3.Zero);
        reconciler.Record(3, Vector3.Zero);
        Assert.False(reconciler.TryGetClaim(1, out _));
        Assert.False(reconciler.TryGetClaim(0, out _));
        Assert.Equal(CorrectionKind.None, reconciler.Check(1, new Vector3(9, 0, 0)).Kind);
        Assert.Throws<ArgumentOutOfRangeException>(() => new Reconciler(0));
    }

    [Fact]
    public void ARefusedMoveSnaps()
    {
        var correction = Reconciler.Refused(new Vector3(3, 0, 0), new Vector3(1, 0, 0));
        Assert.Equal(CorrectionKind.Snap, correction.Kind);
        Assert.Equal(-2f, correction.Offset.X);
    }
}

public class SnapshotBufferTests
{
    [Fact]
    public void SamplesAreBracketedAndBlended()
    {
        var buffer = new SnapshotBuffer<float>();
        buffer.Add(1.0, 10f);
        buffer.Add(1.1, 20f);
        buffer.Add(1.2, 40f);
        Assert.True(buffer.TrySample(1.15, out var from, out var to, out var t));
        Assert.Equal(20f, from);
        Assert.Equal(40f, to);
        Assert.Equal(0.5f, t, 4);
    }

    [Fact]
    public void ItHoldsAtTheEdgesInsteadOfExtrapolating()
    {
        var buffer = new SnapshotBuffer<float>();
        Assert.False(buffer.TrySample(0, out _, out _, out _));
        buffer.Add(1.0, 10f);
        buffer.Add(2.0, 20f);
        buffer.TrySample(0.5, out var a, out var b, out var t);
        Assert.Equal((10f, 10f, 0f), (a, b, t));
        buffer.TrySample(3.0, out a, out b, out t);
        Assert.Equal((20f, 20f, 1f), (a, b, t));
    }

    [Fact]
    public void LateAndBadSamplesAreIgnoredAndCapacityIsKept()
    {
        var buffer = new SnapshotBuffer<int>(capacity: 2);
        Assert.True(buffer.Add(1, 1));
        Assert.False(buffer.Add(1, 2));
        Assert.False(buffer.Add(0.5, 3));
        Assert.False(buffer.Add(double.NaN, 3));
        buffer.Add(2, 2);
        buffer.Add(3, 3);
        Assert.Equal(2, buffer.Count);
        buffer.TrySample(0, out var first, out _, out _);
        Assert.Equal(2, first);
        buffer.Clear();
        Assert.Equal(0, buffer.Count);
        Assert.Throws<ArgumentOutOfRangeException>(() => new SnapshotBuffer<int>(1));
    }
}

public class SimulatedLinkTests
{
    static List<(double At, int Message)> Run(LinkConditions conditions, ulong seed)
    {
        var link = new SimulatedLink<int>(conditions, seed);
        var log = new List<(double, int)>();
        var into = new List<int>();
        for (int tick = 0; tick < 400; tick++)
        {
            double now = tick * 0.05;
            link.Send(tick, now);
            into.Clear();
            link.Receive(now, into);
            foreach (var m in into)
                log.Add((now, m));
        }
        return log;
    }

    [Fact]
    public void TheSameSeedGivesTheSameNetwork()
    {
        var conditions = new LinkConditions { Latency = 0.08, Jitter = 0.05, Loss = 0.1f, Ordered = false };
        Assert.Equal(Run(conditions, 9), Run(conditions, 9));
        Assert.NotEqual(Run(conditions, 9), Run(conditions, 10));
    }

    [Fact]
    public void LatencyDelaysAndLossDrops()
    {
        var link = new SimulatedLink<int>(new LinkConditions { Latency = 0.1, Loss = 0.2f }, 1);
        var into = new List<int>();
        for (int i = 0; i < 1000; i++)
            link.Send(i, 0);
        link.Receive(0.09, into);
        Assert.Empty(into);
        link.Receive(0.1, into);
        Assert.Equal(link.Delivered, into.Count);
        Assert.Equal(1000, link.Sent);
        Assert.Equal(1000, link.Lost + link.Delivered);
        Assert.InRange(link.Lost, 150, 250);
        Assert.Equal(0, link.InFlight);
    }

    [Fact]
    public void AnOrderedLinkNeverReorders()
    {
        var log = Run(new LinkConditions { Latency = 0.05, Jitter = 0.2, Ordered = true }, 4);
        var messages = log.Select(l => l.Message).ToList();
        Assert.Equal(messages.OrderBy(m => m), messages);
    }

    [Fact]
    public void AnUnorderedLinkWithJitterCanReorder()
    {
        var log = Run(new LinkConditions { Latency = 0.05, Jitter = 0.2, Ordered = false }, 4);
        var messages = log.Select(l => l.Message).ToList();
        Assert.NotEqual(messages.OrderBy(m => m), messages);
    }

    [Fact]
    public void APerfectLinkDeliversImmediately()
    {
        var link = new SimulatedLink<string>(LinkConditions.Perfect, 1);
        link.Send("hi", 5);
        var into = new List<string>();
        link.Receive(5, into);
        Assert.Equal(new[] { "hi" }, into);
        Assert.Throws<ArgumentNullException>(() => link.Receive(5, null!));
        Assert.Throws<ArgumentNullException>(() => new SimulatedLink<int>(null!, 1));
    }
}
