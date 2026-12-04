using System;
using System.Collections.Generic;

namespace Tickwright
{
    /// <summary>One point produced by <see cref="Scatter.JitteredGrid"/>.</summary>
    public readonly struct ScatterPoint
    {
        /// <summary>Creates a point.</summary>
        public ScatterPoint(float x, float z, float a, float b, float c)
        {
            X = x;
            Z = z;
            A = a;
            B = b;
            C = c;
        }

        /// <summary>Position on the first axis.</summary>
        public float X { get; }

        /// <summary>Position on the second axis.</summary>
        public float Z { get; }

        /// <summary>A uniform value in [0, 1), for example for size.</summary>
        public float A { get; }

        /// <summary>A uniform value in [0, 1), for example for rotation.</summary>
        public float B { get; }

        /// <summary>A uniform value in [0, 1), for example for a variant choice.</summary>
        public float C { get; }
    }

    /// <summary>
    /// Seeded placement of decoration such as trees or rocks. A jittered grid keeps spacing inside a
    /// predictable band, unlike pure random placement, and the same seed always gives the same points.
    /// </summary>
    public static class Scatter
    {
        /// <summary>
        /// Places one point per grid cell of size <paramref name="spacing"/> inside the rectangle,
        /// moved by up to <paramref name="jitter"/> on each axis (clamped to 45% of the spacing so
        /// neighbours never swap cells). <paramref name="keep"/> may reject points; rejected points
        /// still consume random numbers, so a filter never shifts the other points.
        /// </summary>
        public static List<ScatterPoint> JitteredGrid(ulong seed, float minX, float minZ, float maxX, float maxZ, float spacing, float jitter, Func<float, float, bool>? keep = null)
        {
            if (!(spacing > 0f) || float.IsInfinity(spacing))
                throw new ArgumentOutOfRangeException(nameof(spacing), spacing, "Spacing must be a positive, finite number.");
            if (float.IsNaN(jitter))
                jitter = 0f;
            jitter = Math.Max(0f, Math.Min(jitter, spacing * 0.45f));

            var points = new List<ScatterPoint>();
            var random = new DeterministicRandom(seed);
            int columns = CellCount(minX, maxX, spacing);
            int rows = CellCount(minZ, maxZ, spacing);
            for (int row = 0; row < rows; row++)
            {
                float z = minZ + spacing * (row + 0.5f);
                for (int column = 0; column < columns; column++)
                {
                    float x = minX + spacing * (column + 0.5f);
                    float px = x + (random.NextFloat() * 2f - 1f) * jitter;
                    float pz = z + (random.NextFloat() * 2f - 1f) * jitter;
                    float a = random.NextFloat();
                    float b = random.NextFloat();
                    float c = random.NextFloat();
                    if (keep != null && !keep(px, pz))
                        continue;
                    points.Add(new ScatterPoint(px, pz, a, b, c));
                }
            }
            return points;
        }

        static int CellCount(float min, float max, float spacing)
        {
            if (!(max > min))
                return 0;
            double count = Math.Ceiling((max - min) / spacing - 0.5);
            if (count > 1_000_000)
                throw new ArgumentException("The area holds more than a million cells on one axis; increase the spacing.");
            return Math.Max(0, (int)count);
        }
    }
}
