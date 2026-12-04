using System;

namespace Tickwright
{
    /// <summary>
    /// A fixed simulation rate, such as 20 or 60 ticks per second. Converts between ticks and seconds.
    /// </summary>
    public readonly struct TickRate : IEquatable<TickRate>
    {
        /// <summary>Creates a rate. <paramref name="ticksPerSecond"/> must be between 1 and 1000.</summary>
        public TickRate(int ticksPerSecond)
        {
            if (ticksPerSecond < 1 || ticksPerSecond > 1000)
                throw new ArgumentOutOfRangeException(nameof(ticksPerSecond), ticksPerSecond, "A tick rate must be between 1 and 1000 ticks per second.");
            TicksPerSecond = ticksPerSecond;
        }

        /// <summary>Ticks in one second of simulated time.</summary>
        public int TicksPerSecond { get; }

        /// <summary>Length of one tick in seconds, as a double for accumulators.</summary>
        public double TickSeconds => 1.0 / TicksPerSecond;

        /// <summary>Length of one tick in seconds, as a float for simulation maths.</summary>
        public float DeltaTime => 1f / TicksPerSecond;

        /// <summary>Seconds of simulated time that <paramref name="ticks"/> ticks cover.</summary>
        public double ToSeconds(long ticks) => ticks / (double)TicksPerSecond;

        /// <summary>Whole ticks that fit in <paramref name="seconds"/>, rounded to the nearest tick.</summary>
        public long ToTicks(double seconds) => (long)Math.Round(seconds * TicksPerSecond, MidpointRounding.AwayFromZero);

        /// <inheritdoc />
        public bool Equals(TickRate other) => TicksPerSecond == other.TicksPerSecond;

        /// <inheritdoc />
        public override bool Equals(object? obj) => obj is TickRate other && Equals(other);

        /// <inheritdoc />
        public override int GetHashCode() => TicksPerSecond;

        /// <inheritdoc />
        public override string ToString() => TicksPerSecond + " Hz";

        /// <summary>Equality.</summary>
        public static bool operator ==(TickRate left, TickRate right) => left.Equals(right);

        /// <summary>Inequality.</summary>
        public static bool operator !=(TickRate left, TickRate right) => !left.Equals(right);
    }
}
