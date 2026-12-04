using System;

namespace Tickwright.Authority
{
    /// <summary>
    /// Remembers one value per tick for the last <see cref="Capacity"/> ticks: typically a body's
    /// position, for lag compensation. When a client says "I hit them at tick 1040", the server looks
    /// up where the target was at tick 1040 instead of where it is now.
    /// </summary>
    /// <remarks>
    /// Lookups are O(1). Ticks older than the window, or not yet recorded, are refused rather than
    /// approximated, so a client cannot rewind further than the server allows by claiming an ancient
    /// tick. Choose the capacity from the largest latency you are willing to compensate.
    /// </remarks>
    public sealed class RewindBuffer<T>
    {
        readonly long[] _ticks;
        readonly T[] _values;

        /// <summary>Creates a buffer holding <paramref name="capacity"/> ticks.</summary>
        public RewindBuffer(int capacity)
        {
            if (capacity < 1)
                throw new ArgumentOutOfRangeException(nameof(capacity), capacity, "Capacity must be at least 1.");
            _ticks = new long[capacity];
            _values = new T[capacity];
            for (int i = 0; i < capacity; i++)
                _ticks[i] = long.MinValue;
            LatestTick = long.MinValue;
        }

        /// <summary>How many ticks are kept.</summary>
        public int Capacity => _ticks.Length;

        /// <summary>The newest recorded tick, or <see cref="long.MinValue"/> when empty.</summary>
        public long LatestTick { get; private set; }

        /// <summary>
        /// Records the value for <paramref name="tick"/>. Ticks must not go backwards; recording the
        /// same tick again overwrites it.
        /// </summary>
        public void Record(long tick, T value)
        {
            if (tick < 0)
                throw new ArgumentOutOfRangeException(nameof(tick), tick, "Ticks are not negative.");
            if (LatestTick != long.MinValue && tick < LatestTick)
                throw new ArgumentException("Tick " + tick + " is older than the latest recorded tick " + LatestTick + ".", nameof(tick));
            int slot = (int)(tick % _ticks.Length);
            _ticks[slot] = tick;
            _values[slot] = value;
            LatestTick = tick;
        }

        /// <summary>Gets the value recorded for exactly <paramref name="tick"/>, if it is still in the window.</summary>
        public bool TryGet(long tick, out T value)
        {
            if (tick >= 0)
            {
                int slot = (int)(tick % _ticks.Length);
                if (_ticks[slot] == tick)
                {
                    value = _values[slot];
                    return true;
                }
            }
            value = default!;
            return false;
        }

        /// <summary>Forgets everything.</summary>
        public void Clear()
        {
            for (int i = 0; i < _ticks.Length; i++)
            {
                _ticks[i] = long.MinValue;
                _values[i] = default!;
            }
            LatestTick = long.MinValue;
        }
    }
}
