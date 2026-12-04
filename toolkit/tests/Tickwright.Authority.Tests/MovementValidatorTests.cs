using System.Numerics;

namespace Tickwright.Authority.Tests;

public class MovementValidatorTests
{
    static readonly MovementLimits Limits = new();
    static readonly float Dt = Limits.Rate.DeltaTime;

    sealed class Body
    {
        public Vector3 Position;
        public MovementBudget Budget;

        public MoveCheck Claim(Vector3 claim, IMovementBlocker? blocker = null, bool bursting = false)
        {
            MovementValidator.Refill(ref Budget, Limits, bursting);
            var check = MovementValidator.Validate(ref Budget, Position, claim, Limits, blocker);
            Position = check.Position;
            return check;
        }

        public void SkipTick() => MovementValidator.Refill(ref Budget, Limits);
    }

    [Fact]
    public void AnHonestRunAtTheCapIsAlwaysAccepted()
    {
        var body = new Body();
        for (int i = 0; i < 200; i++)
            Assert.True(body.Claim(body.Position + new Vector3(Limits.MaxSpeed * Dt, 0, 0)).Accepted, "tick " + i);
        Assert.Equal(200 * Limits.MaxSpeed * Dt, body.Position.X, 3);
    }

    [Fact]
    public void ALatePacketMayCoverTwoTicks()
    {
        var body = new Body();
        body.SkipTick();
        var check = body.Claim(new Vector3(2 * 6.4f * Dt, 0, 0));
        Assert.True(check.Accepted);
    }

    [Fact]
    public void ASpeedHackIsHeldToTheCapOverTime()
    {
        var body = new Body();
        int refused = 0;
        for (int i = 0; i < 60; i++)
        {
            var check = body.Claim(body.Position + new Vector3(14f * Dt, 0, 0));
            if (!check.Accepted)
            {
                refused++;
                Assert.Equal(MoveVerdict.Speed, check.Verdict);
            }
        }
        float seconds = 60 * Dt;
        Assert.True(refused > 0);
        Assert.True(body.Position.X <= Limits.MaxSpeed * seconds + Limits.MaxSpeed * Limits.BankSeconds + 0.2f);
    }

    [Fact]
    public void IdlingCannotBankUnlimitedTravel()
    {
        var body = new Body();
        for (int i = 0; i < 1000; i++)
            body.SkipTick();
        Assert.True(body.Budget.Bank <= Limits.MaxSpeed * Limits.BankSeconds + 1e-4f);
        Assert.Equal(MoveVerdict.Speed, body.Claim(new Vector3(5.5f, 0, 0)).Verdict);
    }

    [Fact]
    public void ATeleportIsRefusedAndTheBodyStays()
    {
        var body = new Body { Position = new Vector3(1, 0, 1) };
        var check = body.Claim(new Vector3(60, 0, 1));
        Assert.Equal(MoveVerdict.Teleport, check.Verdict);
        Assert.False(check.Accepted);
        Assert.Equal(new Vector3(1, 0, 1), check.Position);
    }

    [Theory]
    [InlineData(float.NaN, 0f, 0f)]
    [InlineData(0f, float.PositiveInfinity, 0f)]
    [InlineData(0f, 0f, float.NegativeInfinity)]
    public void NonFiniteClaimsAreInvalid(float x, float y, float z)
    {
        var body = new Body();
        var check = body.Claim(new Vector3(x, y, z));
        Assert.Equal(MoveVerdict.Invalid, check.Verdict);
        Assert.Equal(Vector3.Zero, body.Position);
    }

    [Fact]
    public void TheBurstIsOnlyLegalWhileBursting()
    {
        float burst = Limits.BurstSpeed * Dt;
        var dodger = new Body();
        for (int i = 0; i < 6; i++)
            Assert.True(dodger.Claim(dodger.Position + new Vector3(burst, 0, 0), bursting: true).Accepted);

        var faker = new Body();
        int refused = 0;
        for (int i = 0; i < 60; i++)
            refused += faker.Claim(faker.Position + new Vector3(burst, 0, 0)).Accepted ? 0 : 1;
        Assert.True(refused > 0);
    }

    [Fact]
    public void AJumpArcIsLegalAndFlyingIsNot()
    {
        var jumper = new Body();
        float v = Limits.JumpVelocity;
        float y = 0f;
        for (int i = 0; i < 40; i++)
        {
            v -= Limits.Gravity * Dt;
            y = MathF.Max(0f, y + v * Dt);
            var check = jumper.Claim(new Vector3(0, y, 0));
            Assert.True(check.Accepted, "jump tick " + i + " " + check.Verdict);
            if (y <= 0f)
                break;
        }

        var flyer = new Body();
        MoveVerdict verdict = MoveVerdict.Accepted;
        for (int i = 0; i < 40 && verdict == MoveVerdict.Accepted; i++)
            verdict = flyer.Claim(flyer.Position + new Vector3(0, 0.25f, 0)).Verdict;
        Assert.Equal(MoveVerdict.Climb, verdict);
        Assert.True(flyer.Position.Y < 2f);
    }

    [Fact]
    public void WalkingUpASlopeIsNotFlying()
    {
        var body = new Body();
        for (int i = 0; i < 100; i++)
        {
            float step = 4.2f * Dt;
            Assert.True(body.Claim(body.Position + new Vector3(step, step * 0.9f, 0)).Accepted, "tick " + i);
        }
        Assert.True(body.Position.Y > 15f);
    }

    [Fact]
    public void FallingFasterThanTerminalIsRefused()
    {
        var body = new Body { Position = new Vector3(0, 100, 0) };
        Assert.Equal(MoveVerdict.Fall, body.Claim(new Vector3(0, 97, 0)).Verdict);
        Assert.True(body.Claim(new Vector3(0, 98.5f, 0)).Accepted);
    }

    [Fact]
    public void AClosedWallBlocksAndAnOpenGateDoesNot()
    {
        bool gateOpen = false;
        var walls = new BlockerSet();
        walls.Add("gate", 2, -5, 3, 5, () => !gateOpen);
        var body = new Body { Position = new Vector3(1.9f, 0, 0) };
        Assert.Equal(MoveVerdict.Blocked, body.Claim(new Vector3(2.2f, 0, 0), walls).Verdict);
        gateOpen = true;
        Assert.True(body.Claim(new Vector3(2.2f, 0, 0), walls).Accepted);
    }

    [Fact]
    public void AWallThatShutsOnABodyLetsItLeave()
    {
        var walls = new BlockerSet();
        walls.Add("wall", -1, -1, 1, 1);
        var body = new Body();
        Assert.True(body.Claim(new Vector3(0.3f, 0, 0), walls).Accepted);
    }

    [Fact]
    public void AFastDiagonalCannotCutACorner()
    {
        var walls = new BlockerSet();
        walls.Add("pillar", 0, 0, 0.2f, 0.2f);
        Assert.True(walls.Blocks(new Vector3(-0.1f, 0, -0.1f), new Vector3(0.3f, 0, 0.3f)));
        Assert.False(walls.Blocks(new Vector3(-0.1f, 0, 0.5f), new Vector3(0.3f, 0, 0.5f)));
    }

    [Fact]
    public void BlockerIdsMustBeUniqueAndHaveArea()
    {
        var walls = new BlockerSet();
        walls.Add("a", 0, 0, 1, 1);
        Assert.Throws<ArgumentException>(() => walls.Add("a", 2, 2, 3, 3));
        Assert.Throws<ArgumentException>(() => walls.Add("b", 0, 0, 0, 1));
        Assert.Throws<ArgumentException>(() => walls.Add("", 0, 0, 1, 1));
        Assert.Single(walls.Blockers);
    }

    [Fact]
    public void ASlowScaleShrinksTheBudgetAndNaNIsIgnored()
    {
        var slow = new MovementBudget();
        MovementValidator.Refill(ref slow, Limits, speedScale: 0.5f);
        var normal = new MovementBudget();
        MovementValidator.Refill(ref normal, Limits, speedScale: float.NaN);
        Assert.Equal(Limits.MaxSpeed * Dt * 0.5f, slow.Bank, 5);
        Assert.Equal(Limits.MaxSpeed * Dt, normal.Bank, 5);
    }

    [Fact]
    public void TheJumpApexFollowsFromVelocityAndGravity()
    {
        Assert.Equal(5.2f * 5.2f / 36f, Limits.JumpApex, 5);
        Assert.Equal(0f, new MovementLimits { Gravity = 0f }.JumpApex);
    }

    [Fact]
    public void NullLimitsAreRefused()
    {
        var budget = new MovementBudget();
        Assert.Throws<ArgumentNullException>(() => MovementValidator.Refill(ref budget, null!));
        Assert.Throws<ArgumentNullException>(() => MovementValidator.Validate(ref budget, Vector3.Zero, Vector3.One, null!));
    }
}
