using System;
using System.Collections.Generic;

namespace Tickwright.Networking
{
    /// <summary>Latency, jitter and loss for a <see cref="SimulatedLink{T}"/>.</summary>
    public sealed class LinkConditions
    {
        /// <summary>One-way base latency, seconds.</summary>
        public double Latency { get; init; } = 0.05;

        /// <summary>Extra random delay added to each message, from 0 up to this many seconds.</summary>
        public double Jitter { get; init; }

        /// <summary>Probability (0 to 1) that a message is lost.</summary>
        public float Loss { get; init; }

        /// <summary>When true, messages are never delivered before ones sent earlier (like a TCP stream or a reliable ordered channel).</summary>
        public bool Ordered { get; init; } = true;

        /// <summary>A perfect link: no latency, jitter or loss.</summary>
        public static LinkConditions Perfect => new LinkConditions { Latency = 0 };
    }

    /// <summary>
    /// A deterministic fake network for tests and examples. Messages sent at a time are delivered at
    /// that time plus latency and jitter, or lost, according to a seeded random generator, so a test
    /// with a given seed sees exactly the same network every run.
    /// </summary>
    /// <remarks>Time is whatever clock you pass in, usually simulated seconds. Not thread-safe.</remarks>
    public sealed class SimulatedLink<T>
    {
        readonly LinkConditions _conditions;
        readonly List<(double At, long Order, T Message)> _inFlight = new List<(double, long, T)>();
        DeterministicRandom _random;
        double _lastScheduled = double.NegativeInfinity;
        long _order;

        /// <summary>Creates a link.</summary>
        public SimulatedLink(LinkConditions conditions, ulong seed)
        {
            _conditions = conditions ?? throw new ArgumentNullException(nameof(conditions));
            _random = new DeterministicRandom(seed);
        }

        /// <summary>Messages accepted by <see cref="Send"/>.</summary>
        public long Sent { get; private set; }

        /// <summary>Messages lost on the way.</summary>
        public long Lost { get; private set; }

        /// <summary>Messages delivered.</summary>
        public long Delivered { get; private set; }

        /// <summary>Messages still in flight.</summary>
        public int InFlight => _inFlight.Count;

        /// <summary>Sends a message at time <paramref name="now"/>.</summary>
        public void Send(T message, double now)
        {
            Sent++;
            float roll = _random.NextFloat();
            double jitter = _conditions.Jitter > 0 ? _random.NextDouble() * _conditions.Jitter : 0;
            if (roll < _conditions.Loss)
            {
                Lost++;
                return;
            }
            double at = now + Math.Max(0, _conditions.Latency) + jitter;
            if (_conditions.Ordered && at < _lastScheduled)
                at = _lastScheduled;
            _lastScheduled = Math.Max(_lastScheduled, at);
            _inFlight.Add((at, _order++, message));
        }

        /// <summary>Moves every message due by <paramref name="now"/> into <paramref name="into"/>, earliest first.</summary>
        public void Receive(double now, ICollection<T> into)
        {
            if (into == null)
                throw new ArgumentNullException(nameof(into));
            if (_inFlight.Count == 0)
                return;
            _inFlight.Sort((a, b) => a.At != b.At ? a.At.CompareTo(b.At) : a.Order.CompareTo(b.Order));
            int due = 0;
            while (due < _inFlight.Count && _inFlight[due].At <= now)
            {
                into.Add(_inFlight[due].Message);
                due++;
            }
            _inFlight.RemoveRange(0, due);
            Delivered += due;
        }
    }
}
