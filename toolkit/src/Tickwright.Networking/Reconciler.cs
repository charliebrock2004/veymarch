using System;
using System.Numerics;

namespace Tickwright.Networking
{
    /// <summary>How a client should correct its predicted position.</summary>
    public enum CorrectionKind
    {
        /// <summary>The prediction matched the server closely enough.</summary>
        None,
        /// <summary>Blend toward the server position over a few frames.</summary>
        Smooth,
        /// <summary>Jump straight to the server position (a refused move, a respawn).</summary>
        Snap
    }

    /// <summary>A correction for client-side prediction.</summary>
    public readonly struct Correction
    {
        /// <summary>Creates a correction.</summary>
        public Correction(CorrectionKind kind, Vector3 offset)
        {
            Kind = kind;
            Offset = offset;
        }

        /// <summary>What to do.</summary>
        public CorrectionKind Kind { get; }

        /// <summary>Server position minus the position the client claimed for the same sequence.</summary>
        public Vector3 Offset { get; }

        /// <summary>No correction.</summary>
        public static Correction None => new Correction(CorrectionKind.None, Vector3.Zero);
    }

    /// <summary>
    /// Client-side prediction reconciliation. The client records the position it claimed with each
    /// sequence number; when a snapshot reports the sequence the server applied and where the body
    /// really is, the reconciler says whether to ignore, smooth or snap.
    /// </summary>
    /// <remarks>
    /// The server's position always wins. Each sequence is checked once, and sequences older than one
    /// already checked are ignored, so out-of-order snapshots cannot pull the body backwards.
    /// </remarks>
    public sealed class Reconciler
    {
        readonly int[] _sequences;
        readonly Vector3[] _claims;
        int _next;
        int _lastChecked;

        /// <summary>Creates a reconciler remembering the last <paramref name="capacity"/> claims.</summary>
        public Reconciler(int capacity = 64)
        {
            if (capacity < 1)
                throw new ArgumentOutOfRangeException(nameof(capacity), capacity, "Capacity must be at least 1.");
            _sequences = new int[capacity];
            _claims = new Vector3[capacity];
        }

        /// <summary>Gaps up to this distance are ignored. Metres.</summary>
        public float IgnoreDistance { get; set; } = 0.05f;

        /// <summary>Gaps from this distance up are snapped rather than smoothed. Metres.</summary>
        public float SnapDistance { get; set; } = 1.5f;

        /// <summary>Remembers what the client claimed for <paramref name="sequence"/>. Sequence 0 is reserved for "none".</summary>
        public void Record(int sequence, Vector3 claim)
        {
            _sequences[_next] = sequence;
            _claims[_next] = claim;
            _next = (_next + 1) % _sequences.Length;
        }

        /// <summary>Looks up the claim for a sequence that is still remembered.</summary>
        public bool TryGetClaim(int sequence, out Vector3 claim)
        {
            if (sequence != 0)
            {
                for (int i = 0; i < _sequences.Length; i++)
                {
                    if (_sequences[i] == sequence)
                    {
                        claim = _claims[i];
                        return true;
                    }
                }
            }
            claim = default;
            return false;
        }

        /// <summary>Compares the server's position with the claim for <paramref name="appliedSequence"/>.</summary>
        public Correction Check(int appliedSequence, Vector3 serverPosition)
        {
            if (appliedSequence <= _lastChecked || !TryGetClaim(appliedSequence, out var claim))
                return Correction.None;
            _lastChecked = appliedSequence;
            Vector3 offset = serverPosition - claim;
            float gap = offset.Length();
            if (gap <= IgnoreDistance)
                return Correction.None;
            return new Correction(gap >= SnapDistance ? CorrectionKind.Snap : CorrectionKind.Smooth, offset);
        }

        /// <summary>The server refused a move outright: snap to where it says the body is.</summary>
        public static Correction Refused(Vector3 predicted, Vector3 serverPosition) =>
            new Correction(CorrectionKind.Snap, serverPosition - predicted);
    }
}
