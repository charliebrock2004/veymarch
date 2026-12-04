using Tickwright.Authority;

namespace Tickwright.Diagnostics.Tests;

public class RollingTimingsTests
{
    [Fact]
    public void ReportsWindowStatistics()
    {
        var timings = new RollingTimings(capacity: 4, budgetMs: 20);
        foreach (var ms in new[] { 10f, 20f, 30f, 40f, 50f })
            timings.Add(ms);
        Assert.Equal(4, timings.Count);
        Assert.Equal(5, timings.Total);
        Assert.Equal(3, timings.OverBudgetTotal);
        Assert.Equal(50f, timings.Max);
        Assert.Equal(35f, timings.Mean);
        Assert.Equal(35f, timings.Median);
        Assert.Equal(20f, timings.Percentile(0f));
        Assert.Equal(50f, timings.Percentile(2f));
        Assert.Equal(0.75f, timings.OverBudgetShare);
        Assert.InRange(timings.P95, 48f, 50f);
    }

    [Fact]
    public void IgnoresBadSamplesAndClears()
    {
        var timings = new RollingTimings();
        timings.Add(float.NaN);
        timings.Add(-1);
        Assert.Equal(0, timings.Count);
        Assert.Equal(0f, timings.Mean);
        Assert.Equal(0f, timings.Percentile(0.5f));
        Assert.Equal(0f, timings.OverBudgetShare);
        timings.Add(5);
        timings.Clear();
        Assert.Equal(0, timings.Count);
        Assert.Equal(1, timings.Total);
        Assert.Throws<ArgumentOutOfRangeException>(() => new RollingTimings(1));
        Assert.Throws<ArgumentOutOfRangeException>(() => new RollingTimings(10, 0));
    }
}

public class TimingHistogramTests
{
    [Fact]
    public void PercentilesNeverUnderReport()
    {
        var histogram = new TimingHistogram(maxMs: 100, bucketMs: 1);
        for (int i = 1; i <= 100; i++)
            histogram.Add(i - 0.5f);
        Assert.Equal(100, histogram.Count);
        Assert.Equal(50f, histogram.Percentile(0.5f));
        Assert.Equal(95f, histogram.Percentile(0.95f));
        Assert.Equal(50f, histogram.MeanMs, 3);
        Assert.Equal(10, histogram.CountAbove(89.9f));
    }

    [Fact]
    public void LongSamplesLandInTheLastBucket()
    {
        var histogram = new TimingHistogram(maxMs: 10, bucketMs: 1);
        histogram.Add(1000);
        histogram.Add(float.NaN);
        Assert.Equal(1, histogram.Count);
        Assert.Equal(11f, histogram.Percentile(1f));
        Assert.Equal(0f, new TimingHistogram().Percentile(0.5f));
        Assert.Equal(0f, new TimingHistogram().MeanMs);
        Assert.Throws<ArgumentOutOfRangeException>(() => new TimingHistogram(10, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new TimingHistogram(0.1f, 1));
    }
}

public class ReplayTests
{
    /// <summary>A tiny deterministic world: each participant has a position driven by its intent.</summary>
    sealed class Walkers : IAuthoritativeSimulation<int>
    {
        public readonly SortedDictionary<string, float> Positions = new(StringComparer.Ordinal);
        public long BreakAtTick = -1;

        public void OnJoin(string participantId) => Positions[participantId] = 0f;

        public void OnLeave(string participantId) => Positions.Remove(participantId);

        public void Step(long tick, IReadOnlyList<ParticipantIntent<int>> intents)
        {
            foreach (var slot in intents)
                Positions[slot.ParticipantId] += slot.Intent * 0.1f;
            if (tick == BreakAtTick)
                Positions[Positions.Keys.First()] += 0.0001f;
        }

        public ulong Hash()
        {
            var hasher = new StateHasher();
            foreach (var pair in Positions)
                hasher.Add(pair.Key).Add(pair.Value);
            return hasher.Value;
        }
    }

    static RecordingSimulation<int> Record()
    {
        var original = new Walkers();
        var recorder = new RecordingSimulation<int>(original, original.Hash);
        var host = new AuthorityHost<int>(recorder, new TickRate(30));
        var random = new DeterministicRandom(17);
        host.Join("a");
        host.Join("b");
        for (int t = 0; t < 300; t++)
        {
            if (t == 100)
                host.Join("c");
            if (t == 200)
                host.Leave("a");
            foreach (var id in host.Participants)
            {
                if (random.Chance(0.7f))
                    host.Submit(id, random.Range(-3, 4));
            }
            host.StepOnce();
        }
        return recorder;
    }

    [Fact]
    public void ADeterministicSimulationReplaysExactly()
    {
        var recorder = Record();
        Assert.Equal(300, recorder.Ticks.Count);
        var fresh = new Walkers();
        var report = ReplayVerifier.Verify(recorder.Ticks, fresh, fresh.Hash);
        Assert.True(report.Matched, report.ToString());
        Assert.Equal(300, report.TicksCompared);
        Assert.Equal(report.ExpectedHash, report.ActualHash);
        Assert.Contains("matched", report.ToString());
    }

    [Fact]
    public void TheFirstDivergentTickIsReported()
    {
        var recorder = Record();
        var broken = new Walkers { BreakAtTick = 157 };
        var report = ReplayVerifier.Verify(recorder.Ticks, broken, broken.Hash);
        Assert.False(report.Matched);
        Assert.Equal(157, report.DivergedAtTick);
        Assert.Equal(158, report.TicksCompared);
        Assert.NotEqual(report.ExpectedHash, report.ActualHash);
        Assert.Contains("diverged at tick 157", report.ToString());
    }

    [Fact]
    public void MembershipChangesAreRecordedOnTheRightTick()
    {
        var recorder = Record();
        Assert.Equal(2, recorder.Ticks[0].Membership.Count);
        Assert.Equal((MembershipChange.Join, "c"), recorder.Ticks[100].Membership.Single());
        Assert.Equal((MembershipChange.Leave, "a"), recorder.Ticks[200].Membership.Single());
        Assert.Empty(recorder.Ticks[150].Membership);
        Assert.Equal(new[] { "b", "c" }, recorder.Ticks[250].Intents.Select(i => i.ParticipantId));
    }

    [Fact]
    public void NullArgumentsAreRefused()
    {
        var w = new Walkers();
        Assert.Throws<ArgumentNullException>(() => new RecordingSimulation<int>(null!, w.Hash));
        Assert.Throws<ArgumentNullException>(() => new RecordingSimulation<int>(w, null!));
        Assert.Throws<ArgumentNullException>(() => new RecordingSimulation<int>(w, w.Hash).Step(0, null!));
        Assert.Throws<ArgumentNullException>(() => ReplayVerifier.Verify<int>(null!, w, w.Hash));
        Assert.Throws<ArgumentNullException>(() => ReplayVerifier.Verify(Array.Empty<RecordedTick<int>>(), null!, w.Hash));
        Assert.Throws<ArgumentNullException>(() => ReplayVerifier.Verify(Array.Empty<RecordedTick<int>>(), w, null!));
    }
}
