using System;

namespace Tickwright
{
    /// <summary>
    /// A small seeded pseudo-random generator (xorshift64). The same seed always produces the same
    /// sequence on every platform, because it uses only 64-bit integer operations.
    /// </summary>
    /// <remarks>
    /// Not suitable for cryptography or security decisions. It is a value type: copying it copies the
    /// state, which is useful for snapshots and rollback but means you must pass it by reference
    /// (<c>ref</c>) to advance a shared stream.
    /// </remarks>
    public struct DeterministicRandom
    {
        /// <summary>Seed used in place of zero, which would make xorshift return zero forever.</summary>
        public const ulong ZeroSeedReplacement = 0x9E3779B97F4A7C15UL;

        ulong _state;

        /// <summary>Creates a generator. A seed of zero is replaced by <see cref="ZeroSeedReplacement"/>.</summary>
        public DeterministicRandom(ulong seed)
        {
            _state = seed == 0 ? ZeroSeedReplacement : seed;
        }

        /// <summary>The current internal state. Store it to resume the sequence later.</summary>
        public ulong State => _state == 0 ? ZeroSeedReplacement : _state;

        /// <summary>Returns the next 64-bit value.</summary>
        public ulong NextUInt64()
        {
            if (_state == 0)
                _state = ZeroSeedReplacement;
            _state ^= _state << 13;
            _state ^= _state >> 7;
            _state ^= _state << 17;
            return _state;
        }

        /// <summary>Returns a float in [0, 1) with 24 bits of precision.</summary>
        public float NextFloat() => (NextUInt64() >> 40) / (float)(1UL << 24);

        /// <summary>Returns a double in [0, 1) with 53 bits of precision.</summary>
        public double NextDouble() => (NextUInt64() >> 11) / (double)(1UL << 53);

        /// <summary>Returns a float in [<paramref name="min"/>, <paramref name="max"/>).</summary>
        public float Range(float min, float max) => min + (max - min) * NextFloat();

        /// <summary>
        /// Returns an integer in [<paramref name="minInclusive"/>, <paramref name="maxExclusive"/>),
        /// without modulo bias.
        /// </summary>
        public int Range(int minInclusive, int maxExclusive)
        {
            if (maxExclusive <= minInclusive)
                throw new ArgumentOutOfRangeException(nameof(maxExclusive), "maxExclusive must be greater than minInclusive.");
            ulong span = (ulong)((long)maxExclusive - minInclusive);
            ulong limit = ulong.MaxValue - ulong.MaxValue % span;
            ulong value;
            do
            {
                value = NextUInt64();
            }
            while (value >= limit);
            return (int)((long)minInclusive + (long)(value % span));
        }

        /// <summary>True with probability <paramref name="chance"/> (0 to 1).</summary>
        public bool Chance(float chance) => NextFloat() < chance;
    }
}
