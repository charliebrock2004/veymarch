using System.Numerics;

namespace Tickwright.Authority.Tests;

public class RewindBufferTests
{
    [Fact]
    public void RecentTicksAreFoundAndOldOnesAreRefused()
    {
        var buffer = new RewindBuffer<float>(4);
        for (long t = 0; t < 10; t++)
            buffer.Record(t, t * 10f);
        Assert.True(buffer.TryGet(9, out float now));
        Assert.Equal(90f, now);
        Assert.True(buffer.TryGet(6, out float old));
        Assert.Equal(60f, old);
        Assert.False(buffer.TryGet(5, out _));
        Assert.False(buffer.TryGet(10, out _));
        Assert.False(buffer.TryGet(-1, out _));
        Assert.Equal(9, buffer.LatestTick);
    }

    [Fact]
    public void SkippedTicksAreNotInvented()
    {
        var buffer = new RewindBuffer<int>(8);
        buffer.Record(1, 1);
        buffer.Record(3, 3);
        Assert.False(buffer.TryGet(2, out _));
    }

    [Fact]
    public void TimeCannotGoBackwards()
    {
        var buffer = new RewindBuffer<int>(4);
        buffer.Record(5, 5);
        buffer.Record(5, 6);
        Assert.True(buffer.TryGet(5, out int v));
        Assert.Equal(6, v);
        Assert.Throws<ArgumentException>(() => buffer.Record(4, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => buffer.Record(-1, 0));
    }

    [Fact]
    public void ClearForgetsEverything()
    {
        var buffer = new RewindBuffer<int>(2);
        buffer.Record(0, 1);
        buffer.Clear();
        Assert.False(buffer.TryGet(0, out _));
        buffer.Record(0, 2);
        Assert.Throws<ArgumentOutOfRangeException>(() => new RewindBuffer<int>(0));
    }
}

public class InterestFilterTests
{
    [Fact]
    public void FarBodiesAreLeftOutButTheViewerIsKept()
    {
        var filter = new InterestFilter(50);
        var bodies = new[] { ("me", new Vector3(100, 0, 0)), ("near", new Vector3(130, 50, 0)), ("far", new Vector3(0, 0, 0)) };
        var seen = new List<(string, Vector3)>();
        filter.Select(new Vector3(100, 0, 0), bodies, b => b.Item2, seen, b => b.Item1 == "me");
        Assert.Equal(new[] { "me", "near" }, seen.Select(s => s.Item1));
    }

    [Fact]
    public void HeightDoesNotCountAndTheEdgeIsIncluded()
    {
        var filter = new InterestFilter(10);
        Assert.True(filter.Relevant(Vector3.Zero, new Vector3(10, 999, 0)));
        Assert.False(filter.Relevant(Vector3.Zero, new Vector3(10.01f, 0, 0)));
        Assert.True(filter.Relevant(Vector3.Zero, new Vector3(6, 0, 8)));
    }

    [Fact]
    public void BadArgumentsAreRefused()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new InterestFilter(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new InterestFilter(float.PositiveInfinity));
        var filter = new InterestFilter(1);
        Assert.Throws<ArgumentNullException>(() => filter.Select<int>(Vector3.Zero, null!, _ => Vector3.Zero, new List<int>()));
        Assert.Throws<ArgumentNullException>(() => filter.Select(Vector3.Zero, new[] { 1 }, null!, new List<int>()));
        Assert.Throws<ArgumentNullException>(() => filter.Select(Vector3.Zero, new[] { 1 }, _ => Vector3.Zero, null!));
    }
}
