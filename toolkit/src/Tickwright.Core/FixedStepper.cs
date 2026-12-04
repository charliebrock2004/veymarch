using System;

namespace Tickwright
{
    /// <summary>
    /// Turns variable real (frame) time into whole fixed ticks. Call <see cref="Advance"/> once per
    /// frame with the frame's duration; it reports how many ticks to run.
    /// </summary>
    /// <remarks>
    /// <para>
    /// At most <see cref="MaxStepsPerAdvance"/> ticks run per call. When a long hitch would need
    /// more, the excess is discarded and added to <see cref="DroppedSeconds"/> instead of being
    /// carried forward. That prevents the "spiral of death", where catching up makes the next frame
    /// even longer.
    /// </para>
    /// <para>
    /// Frame times summed in floating point often land a hair under a whole tick (for example
    /// 1/60 + 1/60 + 1/60 at 20 Hz). A small epsilon keeps that tick from being lost.
    /// </para>
    /// <para>This type is not thread-safe. Use one instance per simulation loop.</para>
    /// </remarks>
    public sealed class FixedStepper
    {
        /// <summary>The default cap on ticks per <see cref="Advance"/> call.</summary>
        public const int DefaultMaxStepsPerAdvance = 5;

        const double Epsilon = 1e-9;
        double _accumulator;

        /// <summary>Creates a stepper for <paramref name="rate"/>.</summary>
        public FixedStepper(TickRate rate, int maxStepsPerAdvance = DefaultMaxStepsPerAdvance)
        {
            if (rate.TicksPerSecond == 0)
                throw new ArgumentException("Use a TickRate created with a tick count.", nameof(rate));
            if (maxStepsPerAdvance < 1)
                throw new ArgumentOutOfRangeException(nameof(maxStepsPerAdvance), maxStepsPerAdvance, "At least one step per advance is required.");
            Rate = rate;
            MaxStepsPerAdvance = maxStepsPerAdvance;
        }

        /// <summary>The fixed rate.</summary>
        public TickRate Rate { get; }

        /// <summary>The most ticks a single <see cref="Advance"/> call will report.</summary>
        public int MaxStepsPerAdvance { get; }

        /// <summary>Real time discarded because a frame was too long to catch up, in seconds.</summary>
        public double DroppedSeconds { get; private set; }

        /// <summary>Total ticks reported since construction or the last <see cref="Reset"/>.</summary>
        public long TotalSteps { get; private set; }

        /// <summary>
        /// How far real time has moved between the last tick and the next, from 0 to 1.
        /// Use it to interpolate rendering between the previous and current simulation states.
        /// </summary>
        public float Alpha => (float)Clamp01(_accumulator / Rate.TickSeconds);

        /// <summary>
        /// Adds <paramref name="realSeconds"/> of real time and returns the number of ticks to run
        /// now. Negative, NaN and infinite values count as zero.
        /// </summary>
        public int Advance(double realSeconds)
        {
            if (double.IsNaN(realSeconds) || double.IsInfinity(realSeconds) || realSeconds < 0)
                realSeconds = 0;

            double tick = Rate.TickSeconds;
            _accumulator += realSeconds;
            int steps = 0;
            while (_accumulator + Epsilon >= tick && steps < MaxStepsPerAdvance)
            {
                _accumulator -= tick;
                steps++;
            }

            if (_accumulator + Epsilon >= tick)
            {
                double backlog = Math.Floor(_accumulator / tick + Epsilon) * tick;
                DroppedSeconds += backlog;
                _accumulator -= backlog;
            }

            if (_accumulator < 0)
                _accumulator = 0;
            TotalSteps += steps;
            return steps;
        }

        /// <summary>Clears accumulated time, dropped time and the step count.</summary>
        public void Reset()
        {
            _accumulator = 0;
            DroppedSeconds = 0;
            TotalSteps = 0;
        }

        static double Clamp01(double value) => value < 0 ? 0 : value > 1 ? 1 : value;
    }
}
