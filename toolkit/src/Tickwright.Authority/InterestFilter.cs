using System;
using System.Collections.Generic;
using System.Numerics;

namespace Tickwright.Authority
{
    /// <summary>
    /// Decides which entities a viewer should receive in its snapshot: everything within a radius on
    /// the ground plane, plus the viewer itself. Sending less saves bandwidth and limits what a
    /// modified client can learn about distant players.
    /// </summary>
    public sealed class InterestFilter
    {
        /// <summary>Creates a filter with the given radius in metres.</summary>
        public InterestFilter(float radius)
        {
            if (!(radius > 0f) || float.IsInfinity(radius))
                throw new ArgumentOutOfRangeException(nameof(radius), radius, "The radius must be a positive, finite number.");
            Radius = radius;
        }

        /// <summary>The relevance radius in metres, measured on the X/Z plane.</summary>
        public float Radius { get; }

        /// <summary>True when <paramref name="other"/> is within the radius of <paramref name="viewer"/>.</summary>
        public bool Relevant(Vector3 viewer, Vector3 other)
        {
            float dx = other.X - viewer.X;
            float dz = other.Z - viewer.Z;
            return dx * dx + dz * dz <= Radius * Radius;
        }

        /// <summary>
        /// Appends to <paramref name="into"/> every item within the radius of <paramref name="viewer"/>,
        /// in the order given. Items for which <paramref name="isViewer"/> returns true are always kept.
        /// </summary>
        public void Select<T>(Vector3 viewer, IEnumerable<T> items, Func<T, Vector3> positionOf, ICollection<T> into, Func<T, bool>? isViewer = null)
        {
            if (items == null)
                throw new ArgumentNullException(nameof(items));
            if (positionOf == null)
                throw new ArgumentNullException(nameof(positionOf));
            if (into == null)
                throw new ArgumentNullException(nameof(into));
            foreach (var item in items)
            {
                if ((isViewer != null && isViewer(item)) || Relevant(viewer, positionOf(item)))
                    into.Add(item);
            }
        }
    }
}
