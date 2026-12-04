using System;

namespace Tickwright.Diagnostics
{
    /// <summary>
    /// A whole-session histogram of durations in fixed-width buckets. Memory is fixed however long the
    /// session runs, so a percentile covers the entire run rather than a recent window.
    /// </summary>
    public sealed class TimingHistogram
    {
        readonly long[] _buckets;

        /// <summary>Creates a histogram from 0 to <paramref name="maxMs"/> in buckets of <paramref name="bucketMs"/>. Longer samples land in the last bucket.</summary>
        public TimingHistogram(float maxMs = 250f, float bucketMs = 0.5f)
        {
            if (!(bucketMs > 0f))
                throw new ArgumentOutOfRangeException(nameof(bucketMs), bucketMs, "Bucket width must be positive.");
            if (!(maxMs >= bucketMs) || maxMs / bucketMs > 1_000_000)
                throw new ArgumentOutOfRangeException(nameof(maxMs), maxMs, "maxMs must be at least one bucket and at most a million buckets.");
            BucketMs = bucketMs;
            _buckets = new long[(int)Math.Ceiling(maxMs / bucketMs) + 1];
        }

        /// <summary>Bucket width in milliseconds.</summary>
        public float BucketMs { get; }

        /// <summary>Samples added.</summary>
        public long Count { get; private set; }

        /// <summary>Sum of all samples, milliseconds.</summary>
        public double SumMs { get; private set; }

        /// <summary>Mean of all samples, milliseconds.</summary>
        public float MeanMs => Count == 0 ? 0f : (float)(SumMs / Count);

        /// <summary>Adds a sample. Negative and NaN values are ignored.</summary>
        public void Add(float ms)
        {
            if (float.IsNaN(ms) || ms < 0f)
                return;
            int i = Math.Min(_buckets.Length - 1, (int)(ms / BucketMs));
            _buckets[i]++;
            Count++;
            SumMs += ms;
        }

        /// <summary>
        /// Upper edge of the bucket holding the <paramref name="p"/>-th sample (0 to 1). Never reports
        /// less than the true value, and over-reports by at most one bucket width.
        /// </summary>
        public float Percentile(float p)
        {
            if (Count == 0)
                return 0f;
            long rank = (long)Math.Ceiling(Math.Max(0f, Math.Min(1f, p)) * Count);
            if (rank < 1)
                rank = 1;
            long seen = 0;
            for (int i = 0; i < _buckets.Length; i++)
            {
                seen += _buckets[i];
                if (seen >= rank)
                    return (i + 1) * BucketMs;
            }
            return _buckets.Length * BucketMs;
        }

        /// <summary>Samples in buckets entirely above <paramref name="ms"/>.</summary>
        public long CountAbove(float ms)
        {
            long over = 0;
            int from = Math.Max(0, Math.Min(_buckets.Length - 1, (int)(ms / BucketMs) + 1));
            for (int i = from; i < _buckets.Length; i++)
                over += _buckets[i];
            return over;
        }
    }
}
