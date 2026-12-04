using System;

namespace Tickwright
{
    /// <summary>
    /// Builds a 64-bit FNV-1a fingerprint of simulation state, value by value: <c>new StateHasher().Add(x).Add(y).Value</c>. Two runs that produce
    /// the same sequence of values produce the same hash, which makes divergence cheap to detect:
    /// compare one number per tick instead of the whole world.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Floats are hashed by their bit pattern, so 0.1f + 0.2f and 0.3f hash differently when their
    /// bits differ. That is intentional: determinism checks need bit-exact equality. All NaN values
    /// are hashed as one canonical NaN, and -0 is hashed as +0, because those differences do not
    /// change simulation behaviour.
    /// </para>
    /// <para>FNV-1a is not a cryptographic hash. Do not use it to detect deliberate tampering.</para>
    /// </remarks>
    public sealed class StateHasher
    {
        const ulong OffsetBasis = 14695981039346656037UL;
        const ulong Prime = 1099511628211UL;

        ulong _hash = OffsetBasis;

        /// <summary>The hash of everything added so far.</summary>
        public ulong Value => _hash;

        /// <summary>Starts the hash again from empty.</summary>
        public StateHasher Reset()
        {
            _hash = OffsetBasis;
            return this;
        }

        /// <summary>Adds a 64-bit integer.</summary>
        public StateHasher Add(long value) => AddBits(unchecked((ulong)value));

        /// <summary>Adds a 64-bit unsigned integer.</summary>
        public StateHasher Add(ulong value) => AddBits(value);

        /// <summary>Adds a 32-bit integer.</summary>
        public StateHasher Add(int value) => AddBits(unchecked((ulong)(uint)value));

        /// <summary>Adds a boolean.</summary>
        public StateHasher Add(bool value) => AddBits(value ? 1UL : 0UL);

        /// <summary>Adds a float by its bit pattern (NaN and -0 canonicalised).</summary>
        public StateHasher Add(float value)
        {
            if (float.IsNaN(value))
                value = float.NaN;
            else if (value == 0f)
                value = 0f;
            return AddBits(unchecked((ulong)(uint)BitConverter.SingleToInt32Bits(value)));
        }

        /// <summary>Adds a double by its bit pattern (NaN and -0 canonicalised).</summary>
        public StateHasher Add(double value)
        {
            if (double.IsNaN(value))
                value = double.NaN;
            else if (value == 0d)
                value = 0d;
            return AddBits(unchecked((ulong)BitConverter.DoubleToInt64Bits(value)));
        }

        /// <summary>Adds a string as its UTF-16 code units, preceded by its length. Null hashes as length -1.</summary>
        public StateHasher Add(string? value)
        {
            if (value == null)
                return Add(-1);
            Add(value.Length);
            foreach (char c in value)
            {
                AddByte((byte)c);
                AddByte((byte)(c >> 8));
            }
            return this;
        }

        StateHasher AddBits(ulong bits)
        {
            for (int i = 0; i < 8; i++)
            {
                AddByte((byte)bits);
                bits >>= 8;
            }
            return this;
        }

        void AddByte(byte b)
        {
            _hash ^= b;
            _hash *= Prime;
        }

        /// <inheritdoc />
        public override string ToString() => Value.ToString("x16", System.Globalization.CultureInfo.InvariantCulture);
    }
}
