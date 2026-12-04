using System;
using System.Numerics;

namespace Tickwright.Authority
{
    /// <summary>
    /// Limits a server enforces on positions a client claims. Units are metres and seconds, Y up.
    /// Create one per kind of mover and share it.
    /// </summary>
    public sealed class MovementLimits
    {
        /// <summary>Fixed tick rate the claims arrive at.</summary>
        public TickRate Rate { get; init; } = new TickRate(20);

        /// <summary>Highest sustained horizontal speed, metres per second.</summary>
        public float MaxSpeed { get; init; } = 7f;

        /// <summary>Speed allowed while a short burst (a dodge, a dash) is active.</summary>
        public float BurstSpeed { get; init; } = 9f;

        /// <summary>A single claim further than this is a teleport, not lag. Metres.</summary>
        public float TeleportDistance { get; init; } = 6f;

        /// <summary>Tolerance for float error and step-ups, borrowed from the next tick, never granted for free. Metres.</summary>
        public float ClaimSlack { get; init; } = 0.15f;

        /// <summary>Travel a client may bank when packets bunch up, in seconds at <see cref="MaxSpeed"/>.</summary>
        public float BankSeconds { get; init; } = 0.5f;

        /// <summary>Fastest fall, metres per second.</summary>
        public float TerminalFallSpeed { get; init; } = 40f;

        /// <summary>Upward speed at the start of a jump, metres per second. Zero disables jumping.</summary>
        public float JumpVelocity { get; init; } = 5.2f;

        /// <summary>Gravity, metres per second squared. Must be positive.</summary>
        public float Gravity { get; init; } = 18f;

        /// <summary>
        /// Extra rise allowed on top of the jump apex, metres. Covers stairs and step-ups. Climbing
        /// faster than the horizontal distance moved (steeper than 45 degrees) uses up the jump.
        /// </summary>
        public float ClimbSlack { get; init; } = 0.5f;

        /// <summary>Highest point a jump can reach, from <see cref="JumpVelocity"/> and <see cref="Gravity"/>.</summary>
        public float JumpApex => Gravity > 0f ? JumpVelocity * JumpVelocity / (2f * Gravity) : 0f;
    }

    /// <summary>Per-body state the validator keeps between ticks. Store one per moving body.</summary>
    public struct MovementBudget
    {
        /// <summary>Horizontal metres the body may still cover. Refilled every tick, capped.</summary>
        public float Bank;

        /// <summary>Steep climb accumulated since the body last stopped rising.</summary>
        public float Ascent;
    }

    /// <summary>Why a claim was refused.</summary>
    public enum MoveVerdict
    {
        /// <summary>The claim was accepted.</summary>
        Accepted,
        /// <summary>The claim contained NaN or infinity.</summary>
        Invalid,
        /// <summary>The claim jumped further than <see cref="MovementLimits.TeleportDistance"/>.</summary>
        Teleport,
        /// <summary>The claim moved further than the banked travel allows.</summary>
        Speed,
        /// <summary>The claim fell faster than terminal velocity.</summary>
        Fall,
        /// <summary>The claim rose higher than a jump allows.</summary>
        Climb,
        /// <summary>The path crosses a closed wall.</summary>
        Blocked
    }

    /// <summary>The outcome of one claim.</summary>
    public readonly struct MoveCheck
    {
        /// <summary>Creates a result.</summary>
        public MoveCheck(MoveVerdict verdict, Vector3 position)
        {
            Verdict = verdict;
            Position = position;
        }

        /// <summary>Accepted, or the reason for refusal.</summary>
        public MoveVerdict Verdict { get; }

        /// <summary>Where the body is now: the claim when accepted, the old position when refused.</summary>
        public Vector3 Position { get; }

        /// <summary>True when the claim was accepted.</summary>
        public bool Accepted => Verdict == MoveVerdict.Accepted;
    }

    /// <summary>Something that can stop movement between two points, such as a wall or a closed gate.</summary>
    public interface IMovementBlocker
    {
        /// <summary>True when moving from <paramref name="from"/> to <paramref name="to"/> would cross a closed barrier.</summary>
        bool Blocks(Vector3 from, Vector3 to);
    }

    /// <summary>
    /// Server-side check for client-predicted movement. The client moves its own body for zero-latency
    /// feel and claims where it ended; the server accepts the claim only inside a travel budget,
    /// a teleport limit, fall and climb limits, and closed walls. A refused claim leaves the body where
    /// the server last agreed, and the client must snap back.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Call <see cref="Refill"/> once per tick for every body, whether or not a claim arrived, then
    /// <see cref="Validate"/> for each claim. Refilling every tick lets one late packet cover two
    /// ticks of honest movement, while the bank cap stops a client from saving up speed.
    /// </para>
    /// <para>
    /// This catches speed hacks, teleports, fly hacks and wall clipping through server-known walls. It
    /// does not replace server-side physics: it trusts the client's collision against geometry the
    /// server does not model.
    /// </para>
    /// </remarks>
    public static class MovementValidator
    {
        /// <summary>
        /// Adds one tick of legal travel to <paramref name="budget"/>.
        /// </summary>
        /// <param name="budget">The body's budget.</param>
        /// <param name="limits">The limits.</param>
        /// <param name="bursting">True while a burst (dodge, dash) is active; allows <see cref="MovementLimits.BurstSpeed"/>.</param>
        /// <param name="speedScale">Multiplier for slows and hastes, clamped to 0.2 to 1.25.</param>
        public static void Refill(ref MovementBudget budget, MovementLimits limits, bool bursting = false, float speedScale = 1f)
        {
            if (limits == null)
                throw new ArgumentNullException(nameof(limits));
            if (float.IsNaN(speedScale))
                speedScale = 1f;
            float speed = bursting ? Math.Max(limits.BurstSpeed, limits.MaxSpeed) : limits.MaxSpeed;
            float step = speed * Math.Max(0.2f, Math.Min(1.25f, speedScale)) * limits.Rate.DeltaTime;
            float cap = Math.Max(step, limits.MaxSpeed * limits.BankSeconds);
            budget.Bank = Math.Min(budget.Bank + step, cap);
        }

        /// <summary>
        /// Checks a claimed position. On acceptance the budget is charged and the claim is returned as
        /// the new position; on refusal nothing changes and <paramref name="current"/> is returned.
        /// </summary>
        public static MoveCheck Validate(ref MovementBudget budget, Vector3 current, Vector3 claim, MovementLimits limits, IMovementBlocker? blocker = null)
        {
            if (limits == null)
                throw new ArgumentNullException(nameof(limits));

            float dx = claim.X - current.X;
            float dy = claim.Y - current.Y;
            float dz = claim.Z - current.Z;
            if (!IsFinite(dx) || !IsFinite(dy) || !IsFinite(dz))
                return new MoveCheck(MoveVerdict.Invalid, current);

            float flat = MathF.Sqrt(dx * dx + dz * dz);
            float full = MathF.Sqrt(flat * flat + dy * dy);
            if (full > limits.TeleportDistance)
                return new MoveCheck(MoveVerdict.Teleport, current);
            if (flat > budget.Bank + limits.ClaimSlack)
                return new MoveCheck(MoveVerdict.Speed, current);

            float maxFall = limits.TerminalFallSpeed * limits.Rate.DeltaTime + limits.ClaimSlack;
            if (-dy > maxFall)
                return new MoveCheck(MoveVerdict.Fall, current);

            // Rising faster than the ground slope spends the jump. A jump buys its apex once.
            float climb = dy - flat;
            float ascent = dy > 0.01f ? budget.Ascent + Math.Max(0f, climb) : 0f;
            if (ascent > limits.JumpApex + limits.ClimbSlack)
                return new MoveCheck(MoveVerdict.Climb, current);

            if (blocker != null && blocker.Blocks(current, claim))
                return new MoveCheck(MoveVerdict.Blocked, current);

            // Slack is borrowed from the next tick, not granted every tick, so it cannot raise the cap.
            budget.Bank = Math.Max(-limits.ClaimSlack, budget.Bank - flat);
            budget.Ascent = ascent;
            return new MoveCheck(MoveVerdict.Accepted, claim);
        }

        static bool IsFinite(float value) => !float.IsNaN(value) && !float.IsInfinity(value);
    }
}
