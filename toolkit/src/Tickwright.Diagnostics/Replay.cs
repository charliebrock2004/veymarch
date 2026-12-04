using System;
using System.Collections.Generic;
using Tickwright.Authority;

namespace Tickwright.Diagnostics
{
    /// <summary>What happened to the participant list before a recorded tick.</summary>
    public enum MembershipChange
    {
        /// <summary>A participant joined.</summary>
        Join,
        /// <summary>A participant left.</summary>
        Leave
    }

    /// <summary>One recorded tick: membership changes before it, every participant's intent, and the state hash after it.</summary>
    public sealed class RecordedTick<TIntent>
    {
        internal RecordedTick(long tick, IReadOnlyList<(MembershipChange Change, string ParticipantId)> membership, IReadOnlyList<ParticipantIntent<TIntent>> intents, ulong hash)
        {
            Tick = tick;
            Membership = membership;
            Intents = intents;
            Hash = hash;
        }

        /// <summary>The tick number.</summary>
        public long Tick { get; }

        /// <summary>Joins and leaves that happened since the previous tick, in order.</summary>
        public IReadOnlyList<(MembershipChange Change, string ParticipantId)> Membership { get; }

        /// <summary>The frame of intents the simulation received.</summary>
        public IReadOnlyList<ParticipantIntent<TIntent>> Intents { get; }

        /// <summary>The state hash after the tick ran.</summary>
        public ulong Hash { get; }
    }

    /// <summary>
    /// Wraps an <see cref="IAuthoritativeSimulation{TIntent}"/> and records every join, leave and intent
    /// frame it receives, plus a hash of the state after each tick. Pass the recorder to an
    /// <see cref="AuthorityHost{TIntent}"/> in place of the simulation.
    /// </summary>
    /// <remarks>
    /// Intents are stored as given, so <typeparamref name="TIntent"/> should be an immutable value
    /// (a struct or a record). Memory grows with the session; record bounded sessions such as tests,
    /// bug reports or matches.
    /// </remarks>
    public sealed class RecordingSimulation<TIntent> : IAuthoritativeSimulation<TIntent>
    {
        readonly IAuthoritativeSimulation<TIntent> _inner;
        readonly Func<ulong> _hash;
        readonly List<RecordedTick<TIntent>> _ticks = new List<RecordedTick<TIntent>>();
        List<(MembershipChange, string)> _membership = new List<(MembershipChange, string)>();

        /// <summary>Creates a recorder around <paramref name="inner"/>. <paramref name="hashState"/> fingerprints the state after each tick.</summary>
        public RecordingSimulation(IAuthoritativeSimulation<TIntent> inner, Func<ulong> hashState)
        {
            _inner = inner ?? throw new ArgumentNullException(nameof(inner));
            _hash = hashState ?? throw new ArgumentNullException(nameof(hashState));
        }

        /// <summary>The ticks recorded so far.</summary>
        public IReadOnlyList<RecordedTick<TIntent>> Ticks => _ticks;

        /// <inheritdoc />
        public void OnJoin(string participantId)
        {
            _membership.Add((MembershipChange.Join, participantId));
            _inner.OnJoin(participantId);
        }

        /// <inheritdoc />
        public void OnLeave(string participantId)
        {
            _membership.Add((MembershipChange.Leave, participantId));
            _inner.OnLeave(participantId);
        }

        /// <inheritdoc />
        public void Step(long tick, IReadOnlyList<ParticipantIntent<TIntent>> intents)
        {
            if (intents == null)
                throw new ArgumentNullException(nameof(intents));
            _inner.Step(tick, intents);
            var copy = new ParticipantIntent<TIntent>[intents.Count];
            for (int i = 0; i < copy.Length; i++)
                copy[i] = intents[i];
            _ticks.Add(new RecordedTick<TIntent>(tick, _membership, copy, _hash()));
            _membership = new List<(MembershipChange, string)>();
        }
    }

    /// <summary>The result of replaying a recording.</summary>
    public readonly struct ReplayReport
    {
        internal ReplayReport(int ticksCompared, long? divergedAtTick, ulong expectedHash, ulong actualHash)
        {
            TicksCompared = ticksCompared;
            DivergedAtTick = divergedAtTick;
            ExpectedHash = expectedHash;
            ActualHash = actualHash;
        }

        /// <summary>Ticks replayed and compared, including the diverging one.</summary>
        public int TicksCompared { get; }

        /// <summary>The first tick whose state hash differed, or null when every tick matched.</summary>
        public long? DivergedAtTick { get; }

        /// <summary>True when every tick matched.</summary>
        public bool Matched => DivergedAtTick == null;

        /// <summary>The recorded hash at the diverging tick (or the last tick when matched).</summary>
        public ulong ExpectedHash { get; }

        /// <summary>The replayed hash at the diverging tick (or the last tick when matched).</summary>
        public ulong ActualHash { get; }

        /// <inheritdoc />
        public override string ToString() => Matched
            ? "Replay matched over " + TicksCompared + " ticks."
            : "Replay diverged at tick " + DivergedAtTick + ": expected " + ExpectedHash.ToString("x16", System.Globalization.CultureInfo.InvariantCulture)
              + ", got " + ActualHash.ToString("x16", System.Globalization.CultureInfo.InvariantCulture) + ".";
    }

    /// <summary>
    /// Replays a recording into a fresh simulation and compares state hashes tick by tick. Use it to
    /// prove a simulation is deterministic, to catch the change that broke determinism, and to turn a
    /// bug report into a reproducible test.
    /// </summary>
    public static class ReplayVerifier
    {
        /// <summary>
        /// Feeds <paramref name="recording"/> into <paramref name="fresh"/> (which must start from the
        /// same initial state as the recorded run) and stops at the first tick whose hash differs.
        /// </summary>
        public static ReplayReport Verify<TIntent>(IReadOnlyList<RecordedTick<TIntent>> recording, IAuthoritativeSimulation<TIntent> fresh, Func<ulong> hashState)
        {
            if (recording == null)
                throw new ArgumentNullException(nameof(recording));
            if (fresh == null)
                throw new ArgumentNullException(nameof(fresh));
            if (hashState == null)
                throw new ArgumentNullException(nameof(hashState));

            ulong expected = 0;
            ulong actual = 0;
            for (int i = 0; i < recording.Count; i++)
            {
                var tick = recording[i];
                foreach (var (change, id) in tick.Membership)
                {
                    if (change == MembershipChange.Join)
                        fresh.OnJoin(id);
                    else
                        fresh.OnLeave(id);
                }
                fresh.Step(tick.Tick, tick.Intents);
                expected = tick.Hash;
                actual = hashState();
                if (expected != actual)
                    return new ReplayReport(i + 1, tick.Tick, expected, actual);
            }
            return new ReplayReport(recording.Count, null, expected, actual);
        }
    }
}
