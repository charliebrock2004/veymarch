namespace Tickwright.Core.Tests;

public class TickRateTests
{
    [Fact]
    public void ConvertsBetweenTicksAndSeconds()
    {
        var rate = new TickRate(20);
        Assert.Equal(0.05, rate.TickSeconds, 12);
        Assert.Equal(0.05f, rate.DeltaTime);
        Assert.Equal(2.5, rate.ToSeconds(50), 12);
        Assert.Equal(60, rate.ToTicks(3.0));
        Assert.Equal("20 Hz", rate.ToString());
        Assert.True(rate == new TickRate(20));
        Assert.True(rate != new TickRate(30));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    [InlineData(1001)]
    public void RefusesNonsenseRates(int hz) =>
        Assert.Throws<ArgumentOutOfRangeException>(() => new TickRate(hz));
}

public class FixedStepperTests
{
    [Fact]
    public void OneSecondOfSixtyHertzFramesIsTwentyTicks()
    {
        var stepper = new FixedStepper(new TickRate(20));
        int steps = 0;
        for (int i = 0; i < 60; i++)
            steps += stepper.Advance(1.0 / 60.0);
        Assert.Equal(20, steps);
        Assert.Equal(20, stepper.TotalSteps);
        Assert.Equal(0, stepper.DroppedSeconds);
    }

    [Fact]
    public void ThreeSixtiethsAreOneTickNotZero()
    {
        // 1/60 summed three times lands a hair under 0.05 in floating point.
        var stepper = new FixedStepper(new TickRate(20));
        int steps = stepper.Advance(1.0 / 60.0) + stepper.Advance(1.0 / 60.0) + stepper.Advance(1.0 / 60.0);
        Assert.Equal(1, steps);
    }

    [Fact]
    public void AHitchIsCappedAndTheRestIsDropped()
    {
        var stepper = new FixedStepper(new TickRate(20), maxStepsPerAdvance: 5);
        int steps = stepper.Advance(2.0);
        Assert.Equal(5, steps);
        Assert.Equal(1.75, stepper.DroppedSeconds, 9);
        Assert.Equal(0, stepper.Advance(0.0));
    }

    [Theory]
    [InlineData(double.NaN)]
    [InlineData(double.PositiveInfinity)]
    [InlineData(-1.0)]
    public void BadTimeDoesNothing(double seconds)
    {
        var stepper = new FixedStepper(new TickRate(20));
        Assert.Equal(0, stepper.Advance(seconds));
        Assert.Equal(0f, stepper.Alpha);
    }

    [Fact]
    public void AlphaIsTheFractionTowardTheNextTick()
    {
        var stepper = new FixedStepper(new TickRate(10));
        stepper.Advance(0.025);
        Assert.Equal(0.25f, stepper.Alpha, 4);
        stepper.Advance(0.1);
        Assert.Equal(0.25f, stepper.Alpha, 4);
    }

    [Fact]
    public void ResetClearsEverything()
    {
        var stepper = new FixedStepper(new TickRate(20), 1);
        stepper.Advance(1.0);
        stepper.Reset();
        Assert.Equal(0, stepper.TotalSteps);
        Assert.Equal(0, stepper.DroppedSeconds);
        Assert.Equal(0f, stepper.Alpha);
    }

    [Fact]
    public void RefusesAZeroStepCap() =>
        Assert.Throws<ArgumentOutOfRangeException>(() => new FixedStepper(new TickRate(20), 0));

    [Fact]
    public void RefusesADefaultRate() =>
        Assert.Throws<ArgumentException>(() => new FixedStepper(default));
}

public class DeterministicRandomTests
{
    [Fact]
    public void TheSameSeedGivesTheSameSequence()
    {
        var a = new DeterministicRandom(42);
        var b = new DeterministicRandom(42);
        for (int i = 0; i < 1000; i++)
            Assert.Equal(a.NextUInt64(), b.NextUInt64());
    }

    [Fact]
    public void TheSequenceIsPinned()
    {
        // Regression guard: changing the generator silently would break every saved seed.
        var random = new DeterministicRandom(1);
        Assert.Equal(1082269761UL, random.NextUInt64());
        Assert.Equal(1152992998833853505UL, random.NextUInt64());
    }

    [Fact]
    public void ZeroSeedIsReplacedNotStuck()
    {
        var random = new DeterministicRandom(0);
        Assert.NotEqual(0UL, random.NextUInt64());
        Assert.Equal(DeterministicRandom.ZeroSeedReplacement, new DeterministicRandom(0).State);
        DeterministicRandom defaulted = default;
        Assert.NotEqual(0UL, defaulted.NextUInt64());
    }

    [Fact]
    public void CopyingTheStructForksTheStream()
    {
        var a = new DeterministicRandom(7);
        a.NextUInt64();
        var fork = a;
        Assert.Equal(a.NextUInt64(), fork.NextUInt64());
    }

    [Fact]
    public void RangesStayInBounds()
    {
        var random = new DeterministicRandom(99);
        var seen = new HashSet<int>();
        for (int i = 0; i < 10_000; i++)
        {
            int n = random.Range(-3, 4);
            Assert.InRange(n, -3, 3);
            seen.Add(n);
            float f = random.NextFloat();
            Assert.InRange(f, 0f, 0.99999994f);
            double d = random.NextDouble();
            Assert.InRange(d, 0.0, 0.9999999999999999);
            float r = random.Range(2f, 5f);
            Assert.InRange(r, 2f, 5f);
        }
        Assert.Equal(7, seen.Count);
    }

    [Fact]
    public void FullIntRangeWorks()
    {
        var random = new DeterministicRandom(5);
        for (int i = 0; i < 100; i++)
            random.Range(int.MinValue, int.MaxValue);
    }

    [Fact]
    public void AnEmptyRangeIsRefused()
    {
        var random = new DeterministicRandom(1);
        Assert.Throws<ArgumentOutOfRangeException>(() => random.Range(3, 3));
    }

    [Fact]
    public void ChanceIsRoughlyRight()
    {
        var random = new DeterministicRandom(123);
        int hits = 0;
        for (int i = 0; i < 100_000; i++)
            hits += random.Chance(0.25f) ? 1 : 0;
        Assert.InRange(hits, 24_000, 26_000);
    }
}

public class ScatterTests
{
    [Fact]
    public void TheSameSeedScattersTheSamePoints()
    {
        var a = Scatter.JitteredGrid(7, 0, 0, 100, 100, 10, 3);
        var b = Scatter.JitteredGrid(7, 0, 0, 100, 100, 10, 3);
        Assert.Equal(100, a.Count);
        Assert.Equal(a.Select(p => (p.X, p.Z, p.A)), b.Select(p => (p.X, p.Z, p.A)));
        Assert.NotEqual(a.Select(p => p.X), Scatter.JitteredGrid(8, 0, 0, 100, 100, 10, 3).Select(p => p.X));
    }

    [Fact]
    public void EveryPointStaysInItsCell()
    {
        var points = Scatter.JitteredGrid(3, 0, 0, 50, 50, 10, 999);
        foreach (var p in points)
        {
            float cx = MathF.Floor(p.X / 10f) * 10f + 5f;
            float cz = MathF.Floor(p.Z / 10f) * 10f + 5f;
            Assert.InRange(MathF.Abs(p.X - cx), 0f, 4.5001f);
            Assert.InRange(MathF.Abs(p.Z - cz), 0f, 4.5001f);
        }
    }

    [Fact]
    public void AFilterDoesNotShiftTheOtherPoints()
    {
        var all = Scatter.JitteredGrid(11, 0, 0, 100, 100, 10, 2);
        var kept = Scatter.JitteredGrid(11, 0, 0, 100, 100, 10, 2, (x, _) => x > 50);
        Assert.Equal(all.Where(p => p.X > 50).Select(p => (p.X, p.Z)), kept.Select(p => (p.X, p.Z)));
    }

    [Fact]
    public void AnEmptyAreaHasNoPoints() =>
        Assert.Empty(Scatter.JitteredGrid(1, 10, 10, 10, 50, 5, 1));

    [Theory]
    [InlineData(0f)]
    [InlineData(-1f)]
    [InlineData(float.NaN)]
    public void BadSpacingIsRefused(float spacing) =>
        Assert.Throws<ArgumentOutOfRangeException>(() => Scatter.JitteredGrid(1, 0, 0, 10, 10, spacing, 1));

    [Fact]
    public void AHugeGridIsRefused() =>
        Assert.Throws<ArgumentException>(() => Scatter.JitteredGrid(1, 0, 0, 1e9f, 1, 1, 0));
}

public class BoundedEventLogTests
{
    [Fact]
    public void EventsAreDrainedOnce()
    {
        var log = new BoundedEventLog<int>();
        log.Add(1);
        log.Add(2);
        var into = new List<int>();
        log.DrainInto(into);
        log.DrainInto(into);
        Assert.Equal(new[] { 1, 2 }, into);
        Assert.Equal(0, log.Count);
    }

    [Fact]
    public void AFullLogDropsAndCounts()
    {
        var log = new BoundedEventLog<int>(2);
        Assert.True(log.Add(1));
        Assert.True(log.Add(2));
        Assert.False(log.Add(3));
        Assert.Equal(1, log.Dropped);
        Assert.Equal(new[] { 1, 2 }, log.Peek());
        log.Clear();
        Assert.Equal(0, log.Count);
        Assert.Equal(1, log.Dropped);
    }

    [Fact]
    public void DrainsIntoAnyCollection()
    {
        var log = new BoundedEventLog<string>();
        log.Add("a");
        var set = new HashSet<string>();
        log.DrainInto(set);
        Assert.Contains("a", set);
        Assert.Throws<ArgumentNullException>(() => log.DrainInto(null!));
    }

    [Fact]
    public void ZeroCapacityIsRefused() =>
        Assert.Throws<ArgumentOutOfRangeException>(() => new BoundedEventLog<int>(0));
}

public class StateHasherTests
{
    [Fact]
    public void AnEmptyHashIsTheFnvOffsetBasis() =>
        Assert.Equal(14695981039346656037UL, new StateHasher().Value);

    [Fact]
    public void TheSameValuesHashTheSame()
    {
        ulong a = new StateHasher().Add(1).Add(2.5f).Add("x").Add(true).Add(3L).Add(4UL).Add(0.5).Value;
        ulong b = new StateHasher().Add(1).Add(2.5f).Add("x").Add(true).Add(3L).Add(4UL).Add(0.5).Value;
        Assert.Equal(a, b);
    }

    [Fact]
    public void OrderMatters() =>
        Assert.NotEqual(new StateHasher().Add(1).Add(2).Value, new StateHasher().Add(2).Add(1).Value);

    [Fact]
    public void FloatsAreBitExact() =>
        Assert.NotEqual(new StateHasher().Add(0.1f + 0.2f).Value, new StateHasher().Add(0.3f + 1e-7f).Value);

    [Fact]
    public void NegativeZeroAndNaNPayloadsAreCanonical()
    {
        Assert.Equal(new StateHasher().Add(0f).Value, new StateHasher().Add(-0f).Value);
        Assert.Equal(new StateHasher().Add(0d).Value, new StateHasher().Add(-0d).Value);
        float otherNaN = BitConverter.Int32BitsToSingle(unchecked((int)0xFFC00001));
        Assert.Equal(new StateHasher().Add(float.NaN).Value, new StateHasher().Add(otherNaN).Value);
        double otherDoubleNaN = BitConverter.Int64BitsToDouble(unchecked((long)0xFFF8000000000001UL));
        Assert.Equal(new StateHasher().Add(double.NaN).Value, new StateHasher().Add(otherDoubleNaN).Value);
    }

    [Fact]
    public void NullEmptyAndShiftedStringsDiffer()
    {
        Assert.NotEqual(new StateHasher().Add((string?)null).Value, new StateHasher().Add("").Value);
        Assert.NotEqual(new StateHasher().Add("ab").Add("c").Value, new StateHasher().Add("a").Add("bc").Value);
    }

    [Fact]
    public void ResetStartsAgain()
    {
        var hasher = new StateHasher().Add(5);
        Assert.Equal(new StateHasher().Value, hasher.Reset().Value);
        Assert.Equal(16, hasher.ToString().Length);
    }
}
