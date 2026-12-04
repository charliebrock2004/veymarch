using System;

namespace Tickwright.Diagnostics
{
    /// <summary>
    /// Statistics over the most recent N durations (frame times, tick times) in milliseconds. Adding a
    /// sample never allocates. Percentile queries sort a scratch copy, so query a few times a second,
    /// not every frame.
    /// </summary>
    public sealed class RollingTimings
    {
        readonly float[] _ring;
        readonly float[] _scratch;
        int _next;

        /// <summary>Creates a window of <paramref name="capacity"/> samples with a budget in milliseconds.</summary>
        public RollingTimings(int capacity = 600, float budgetMs = 1000f / 30f)
        {
            if (capacity < 2)
                throw new ArgumentOutOfRangeException(nameof(capacity), capacity, "Capacity must be at least 2.");
            if (!(budgetMs > 0f))
                throw new ArgumentOutOfRangeException(nameof(budgetMs), budgetMs, "The budget must be positive.");
            _ring = new float[capacity];
            _scratch = new float[capacity];
            BudgetMs = budgetMs;
        }

        /// <summary>A sample above this many milliseconds counts as over budget.</summary>
        public float BudgetMs { get; }

        /// <summary>Samples in the window.</summary>
        public int Count { get; private set; }

        /// <summary>The window size.</summary>
        public int Capacity => _ring.Length;

        /// <summary>Samples added since construction, including ones that left the window.</summary>
        public long Total { get; private set; }

        /// <summary>Samples over budget since construction.</summary>
        public long OverBudgetTotal { get; private set; }

        /// <summary>Adds a sample. Negative and NaN values are ignored.</summary>
        public void Add(float ms)
        {
            if (float.IsNaN(ms) || ms < 0f)
                return;
            _ring[_next] = ms;
            _next = (_next + 1) % _ring.Length;
            if (Count < _ring.Length)
                Count++;
            Total++;
            if (ms > BudgetMs)
                OverBudgetTotal++;
        }

        /// <summary>Empties the window. Lifetime totals are kept.</summary>
        public void Clear()
        {
            Count = 0;
            _next = 0;
        }

        /// <summary>The <paramref name="p"/>-th percentile (0 to 1) of the window, linearly interpolated.</summary>
        public float Percentile(float p)
        {
            if (Count == 0)
                return 0f;
            Array.Copy(_ring, _scratch, Count);
            Array.Sort(_scratch, 0, Count);
            float rank = Math.Max(0f, Math.Min(1f, p)) * (Count - 1);
            int lo = (int)Math.Floor(rank);
            int hi = Math.Min(Count - 1, lo + 1);
            float t = rank - lo;
            return _scratch[lo] + (_scratch[hi] - _scratch[lo]) * t;
        }

        /// <summary>The median of the window.</summary>
        public float Median => Percentile(0.5f);

        /// <summary>The 95th percentile of the window.</summary>
        public float P95 => Percentile(0.95f);

        /// <summary>The largest sample in the window.</summary>
        public float Max
        {
            get
            {
                float max = 0f;
                for (int i = 0; i < Count; i++)
                    max = Math.Max(max, _ring[i]);
                return max;
            }
        }

        /// <summary>The mean of the window.</summary>
        public float Mean
        {
            get
            {
                if (Count == 0)
                    return 0f;
                double sum = 0;
                for (int i = 0; i < Count; i++)
                    sum += _ring[i];
                return (float)(sum / Count);
            }
        }

        /// <summary>Share (0 to 1) of the window over budget.</summary>
        public float OverBudgetShare
        {
            get
            {
                if (Count == 0)
                    return 0f;
                int over = 0;
                for (int i = 0; i < Count; i++)
                {
                    if (_ring[i] > BudgetMs)
                        over++;
                }
                return over / (float)Count;
            }
        }
    }
}
