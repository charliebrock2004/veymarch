using System;
using System.Collections.Generic;

namespace Tickwright.Networking
{
    /// <summary>
    /// Holds recent snapshots of a remote entity so it can be drawn slightly in the past, between two
    /// known states, instead of jumping each time a packet arrives (entity interpolation).
    /// </summary>
    /// <remarks>
    /// Render remote entities at <c>serverTime - interpolationDelay</c>, where the delay is usually two
    /// to three snapshot intervals. Samples must be added in increasing time order; late, out-of-order
    /// samples are ignored.
    /// </remarks>
    public sealed class SnapshotBuffer<T>
    {
        readonly List<(double Time, T Value)> _samples;
        readonly int _capacity;

        /// <summary>Creates a buffer keeping at most <paramref name="capacity"/> samples.</summary>
        public SnapshotBuffer(int capacity = 32)
        {
            if (capacity < 2)
                throw new ArgumentOutOfRangeException(nameof(capacity), capacity, "Capacity must be at least 2.");
            _capacity = capacity;
            _samples = new List<(double, T)>(capacity);
        }

        /// <summary>Samples held.</summary>
        public int Count => _samples.Count;

        /// <summary>Adds a sample. Returns false, and ignores it, when it is not newer than the last one.</summary>
        public bool Add(double time, T value)
        {
            if (double.IsNaN(time) || double.IsInfinity(time))
                return false;
            if (_samples.Count > 0 && time <= _samples[_samples.Count - 1].Time)
                return false;
            if (_samples.Count == _capacity)
                _samples.RemoveAt(0);
            _samples.Add((time, value));
            return true;
        }

        /// <summary>
        /// Finds the two samples around <paramref name="renderTime"/> and the blend factor between them.
        /// Before the first sample, returns the first sample twice; after the last, the last twice
        /// (no extrapolation). Returns false when the buffer is empty.
        /// </summary>
        public bool TrySample(double renderTime, out T from, out T to, out float t)
        {
            if (_samples.Count == 0)
            {
                from = default!;
                to = default!;
                t = 0f;
                return false;
            }
            if (renderTime <= _samples[0].Time)
            {
                from = to = _samples[0].Value;
                t = 0f;
                return true;
            }
            for (int i = 1; i < _samples.Count; i++)
            {
                if (renderTime <= _samples[i].Time)
                {
                    var a = _samples[i - 1];
                    var b = _samples[i];
                    from = a.Value;
                    to = b.Value;
                    t = (float)((renderTime - a.Time) / (b.Time - a.Time));
                    return true;
                }
            }
            from = to = _samples[_samples.Count - 1].Value;
            t = 1f;
            return true;
        }

        /// <summary>Removes every sample.</summary>
        public void Clear() => _samples.Clear();
    }
}
