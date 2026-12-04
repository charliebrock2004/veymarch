namespace Tickwright.Authority.Tests;

public class IntentQueueTests
{
    record struct Input(float Move, bool Jump);

    static Input KeepPresses(Input older, Input newer) => newer with { Jump = older.Jump || newer.Jump };

    [Fact]
    public void FramesFollowJoinOrderNotArrivalOrder()
    {
        var queue = new IntentQueue<int>();
        queue.Join("b");
        queue.Join("a");
        queue.Join("c");
        queue.Submit("c", 3);
        queue.Submit("a", 1);
        var frame = queue.TakeFrame();
        Assert.Equal(new[] { "b", "a", "c" }, frame.Select(s => s.ParticipantId));
        Assert.Equal(new[] { false, true, true }, frame.Select(s => s.Received));
        Assert.Equal(new[] { 0, 1, 3 }, frame.Select(s => s.Intent));
    }

    [Fact]
    public void TwoIntentsBeforeATickKeepThePress()
    {
        var queue = new IntentQueue<Input>(KeepPresses);
        queue.Join("p");
        queue.Submit("p", new Input(1f, true));
        queue.Submit("p", new Input(0.5f, false));
        var slot = queue.TakeFrame()[0];
        Assert.Equal(0.5f, slot.Intent.Move);
        Assert.True(slot.Intent.Jump);
    }

    [Fact]
    public void WithoutAMergeTheNewestWins()
    {
        var queue = new IntentQueue<Input>();
        queue.Join("p");
        queue.Submit("p", new Input(1f, true));
        queue.Submit("p", new Input(0.5f, false));
        Assert.False(queue.TakeFrame()[0].Intent.Jump);
    }

    [Fact]
    public void TakingAFrameClearsIt()
    {
        var queue = new IntentQueue<int>();
        queue.Join("p");
        queue.Submit("p", 9);
        queue.TakeFrame();
        var second = queue.TakeFrame()[0];
        Assert.False(second.Received);
        Assert.Equal(0, second.Intent);
    }

    [Fact]
    public void AnUnknownParticipantCannotSubmit()
    {
        var queue = new IntentQueue<int>();
        Assert.False(queue.Submit("ghost", 1));
        Assert.False(queue.Submit(null!, 1));
        Assert.Empty(queue.TakeFrame());
    }

    [Fact]
    public void LeavingKeepsTheOthersInOrderWithTheirIntents()
    {
        var queue = new IntentQueue<int>();
        foreach (var id in new[] { "a", "b", "c", "d", "e" })
            queue.Join(id);
        queue.Submit("c", 3);
        queue.Submit("e", 5);
        Assert.True(queue.Leave("b"));
        Assert.False(queue.Leave("b"));
        Assert.False(queue.Contains("b"));
        var frame = queue.TakeFrame();
        Assert.Equal(new[] { "a", "c", "d", "e" }, frame.Select(s => s.ParticipantId));
        Assert.Equal(new[] { 0, 3, 0, 5 }, frame.Select(s => s.Intent));
        Assert.False(queue.Submit("b", 1));
    }

    [Fact]
    public void ADuplicateJoinIsRefused()
    {
        var queue = new IntentQueue<int>();
        Assert.True(queue.Join("p"));
        Assert.False(queue.Join("p"));
        Assert.Single(queue.Participants);
        Assert.Throws<ArgumentException>(() => queue.Join(""));
    }

    [Fact]
    public void ManyParticipantsGrowTheQueue()
    {
        var queue = new IntentQueue<int>();
        for (int i = 0; i < 100; i++)
            queue.Join("p" + i);
        queue.Submit("p99", 99);
        Assert.Equal(99, queue.TakeFrame()[99].Intent);
    }
}

public class AuthorityHostTests
{
    sealed class Counter : IAuthoritativeSimulation<int>
    {
        public readonly List<string> Log = new();
        public int Sum;

        public void OnJoin(string participantId) => Log.Add("join " + participantId);

        public void OnLeave(string participantId) => Log.Add("leave " + participantId);

        public void Step(long tick, IReadOnlyList<ParticipantIntent<int>> intents)
        {
            Log.Add("step " + tick);
            foreach (var slot in intents)
                Sum += slot.Intent;
        }
    }

    [Fact]
    public void RealTimeBecomesWholeTicks()
    {
        var sim = new Counter();
        var host = new AuthorityHost<int>(sim, new TickRate(20));
        long stepped = -1;
        host.Stepped += t => stepped = t;
        Assert.Equal(20, Enumerable.Range(0, 60).Sum(_ => host.Advance(1 / 60.0)));
        Assert.Equal(20, host.Tick);
        Assert.Equal(19, stepped);
    }

    [Fact]
    public void IntentsReachTheSimulationOnTheNextTick()
    {
        var sim = new Counter();
        var host = new AuthorityHost<int>(sim, new TickRate(20), (a, b) => a + b);
        host.Join("a");
        host.Join("b");
        Assert.True(host.Submit("a", 2));
        Assert.True(host.Submit("a", 3));
        Assert.True(host.Submit("b", 10));
        Assert.False(host.Submit("x", 100));
        host.StepOnce();
        Assert.Equal(15, sim.Sum);
        host.StepOnce();
        Assert.Equal(15, sim.Sum);
    }

    [Fact]
    public void JoinAndLeaveAreForwardedOnce()
    {
        var sim = new Counter();
        var host = new AuthorityHost<int>(sim, new TickRate(20));
        Assert.True(host.Join("a"));
        Assert.False(host.Join("a"));
        host.StepOnce();
        Assert.True(host.Leave("a"));
        Assert.False(host.Leave("a"));
        Assert.Equal(new[] { "join a", "step 0", "leave a" }, sim.Log);
        Assert.Empty(host.Participants);
    }

    [Fact]
    public void AHitchDropsTimeInsteadOfSpiralling()
    {
        var host = new AuthorityHost<int>(new Counter(), new TickRate(20), maxStepsPerAdvance: 3);
        Assert.Equal(3, host.Advance(10));
        Assert.True(host.Stepper.DroppedSeconds > 9);
    }

    [Fact]
    public void ANullSimulationIsRefused() =>
        Assert.Throws<ArgumentNullException>(() => new AuthorityHost<int>(null!, new TickRate(20)));
}
