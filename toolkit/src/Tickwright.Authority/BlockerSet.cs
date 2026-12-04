using System;
using System.Collections.Generic;
using System.Numerics;

namespace Tickwright.Authority
{
    /// <summary>
    /// A wall the server enforces whatever the client's physics says: an axis-aligned rectangle on
    /// the ground (X/Z) plane that reaches from the ground to the sky. Use a predicate to make it a
    /// gate that opens and closes with game state.
    /// </summary>
    public sealed class RectBlocker
    {
        readonly Func<bool>? _isClosed;

        /// <summary>Creates a blocker. <paramref name="isClosed"/> null means always closed.</summary>
        public RectBlocker(string id, float minX, float minZ, float maxX, float maxZ, Func<bool>? isClosed = null)
        {
            if (string.IsNullOrEmpty(id))
                throw new ArgumentException("A blocker needs an id.", nameof(id));
            if (!(maxX > minX) || !(maxZ > minZ))
                throw new ArgumentException("Blocker " + id + " has no area.");
            Id = id;
            MinX = minX;
            MinZ = minZ;
            MaxX = maxX;
            MaxZ = maxZ;
            _isClosed = isClosed;
        }

        /// <summary>Identifier, unique within a <see cref="BlockerSet"/>.</summary>
        public string Id { get; }

        /// <summary>Lowest X.</summary>
        public float MinX { get; }

        /// <summary>Lowest Z.</summary>
        public float MinZ { get; }

        /// <summary>Highest X.</summary>
        public float MaxX { get; }

        /// <summary>Highest Z.</summary>
        public float MaxZ { get; }

        /// <summary>True when the blocker currently stops movement.</summary>
        public bool IsClosed => _isClosed == null || _isClosed();

        /// <summary>True when the point lies inside or on the edge.</summary>
        public bool Contains(float x, float z) => x >= MinX && x <= MaxX && z >= MinZ && z <= MaxZ;

        /// <summary>Liang-Barsky slab test: does the segment from (x0, z0) to (x1, z1) touch the rectangle?</summary>
        public bool Intersects(float x0, float z0, float x1, float z1)
        {
            float t0 = 0f;
            float t1 = 1f;
            return Clip(-(x1 - x0), x0 - MinX, ref t0, ref t1)
                && Clip(x1 - x0, MaxX - x0, ref t0, ref t1)
                && Clip(-(z1 - z0), z0 - MinZ, ref t0, ref t1)
                && Clip(z1 - z0, MaxZ - z0, ref t0, ref t1);
        }

        static bool Clip(float p, float q, ref float t0, ref float t1)
        {
            if (MathF.Abs(p) < 1e-7f)
                return q >= 0f;
            float r = q / p;
            if (p < 0f)
            {
                if (r > t1)
                    return false;
                if (r > t0)
                    t0 = r;
            }
            else
            {
                if (r < t0)
                    return false;
                if (r < t1)
                    t1 = r;
            }
            return true;
        }
    }

    /// <summary>
    /// A collection of <see cref="RectBlocker"/>s. A body that starts inside a closed blocker (it
    /// spawned there, or a gate shut on it) may always move out, so nobody is trapped.
    /// </summary>
    public sealed class BlockerSet : IMovementBlocker
    {
        readonly List<RectBlocker> _blockers = new List<RectBlocker>();

        /// <summary>Every blocker in insertion order.</summary>
        public IReadOnlyList<RectBlocker> Blockers => _blockers;

        /// <summary>Adds a blocker. Ids must be unique.</summary>
        public RectBlocker Add(string id, float minX, float minZ, float maxX, float maxZ, Func<bool>? isClosed = null)
        {
            foreach (var existing in _blockers)
            {
                if (string.Equals(existing.Id, id, StringComparison.Ordinal))
                    throw new ArgumentException("Duplicate blocker " + id + ".", nameof(id));
            }
            var blocker = new RectBlocker(id, minX, minZ, maxX, maxZ, isClosed);
            _blockers.Add(blocker);
            return blocker;
        }

        /// <inheritdoc />
        public bool Blocks(Vector3 from, Vector3 to)
        {
            foreach (var blocker in _blockers)
            {
                if (!blocker.IsClosed || blocker.Contains(from.X, from.Z))
                    continue;
                if (blocker.Intersects(from.X, from.Z, to.X, to.Z))
                    return true;
            }
            return false;
        }
    }
}
