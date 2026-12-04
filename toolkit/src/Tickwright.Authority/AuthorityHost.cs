using System;
using System.Collections.Generic;

namespace Tickwright.Authority
{
    /// <summary>
    /// The game rules an <see cref="AuthorityHost{TIntent}"/> drives. Implement this with your own world
    /// state. It is the only place where state changes.
    /// </summary>
    public interface IAuthoritativeSimulation<TIntent>
    {
        /// <summary>
        /// Advances the world by one fixed tick. <paramref name="intents"/> holds one slot per
        /// participant in join order, including participants that sent nothing this tick.
        /// </summary>
        void Step(long tick, IReadOnlyList<ParticipantIntent<TIntent>> intents);

        /// <summary>Called when a participant joins, before its first tick.</summary>
        void OnJoin(string participantId);

        /// <summary>Called when a participant leaves.</summary>
        void OnLeave(string participantId);
    }

    /// <summary>
    /// Runs an <see cref="IAuthoritativeSimulation{TIntent}"/> at a fixed rate from real time, feeding
    /// it queued intents in a deterministic order. The same host works in-process (offline play,
    /// listen server, tests) and behind a network transport.
    /// </summary>
    /// <remarks>Not thread-safe. Call every member from the thread that owns the simulation.</remarks>
    public sealed class AuthorityHost<TIntent>
    {
        readonly IAuthoritativeSimulation<TIntent> _simulation;
        readonly IntentQueue<TIntent> _queue;

        /// <summary>Creates a host.</summary>
        /// <param name="simulation">The rules to drive.</param>
        /// <param name="rate">Fixed tick rate.</param>
        /// <param name="merge">How to combine two intents from one participant within a tick. Null keeps the newest.</param>
        /// <param name="maxStepsPerAdvance">Cap on ticks per <see cref="Advance"/>; the excess is dropped, not queued.</param>
        public AuthorityHost(IAuthoritativeSimulation<TIntent> simulation, TickRate rate, IntentMerge<TIntent>? merge = null, int maxStepsPerAdvance = FixedStepper.DefaultMaxStepsPerAdvance)
        {
            _simulation = simulation ?? throw new ArgumentNullException(nameof(simulation));
            _queue = new IntentQueue<TIntent>(merge);
            Stepper = new FixedStepper(rate, maxStepsPerAdvance);
        }

        /// <summary>The next tick number to run. Starts at zero.</summary>
        public long Tick { get; private set; }

        /// <summary>The fixed-step clock, for interpolation alpha and dropped-time diagnostics.</summary>
        public FixedStepper Stepper { get; }

        /// <summary>Participants in join order.</summary>
        public IReadOnlyList<string> Participants => _queue.Participants;

        /// <summary>Raised after every tick with the tick number that just ran.</summary>
        public event Action<long>? Stepped;

        /// <summary>Adds a participant. Returns false if it was already present.</summary>
        public bool Join(string participantId)
        {
            if (!_queue.Join(participantId))
                return false;
            _simulation.OnJoin(participantId);
            return true;
        }

        /// <summary>Removes a participant. Returns false if it was not present.</summary>
        public bool Leave(string participantId)
        {
            if (!_queue.Leave(participantId))
                return false;
            _simulation.OnLeave(participantId);
            return true;
        }

        /// <summary>Queues an intent. Returns false for a participant that has not joined.</summary>
        public bool Submit(string participantId, TIntent intent) => _queue.Submit(participantId, intent);

        /// <summary>Adds real time and runs the whole ticks that are due. Returns the ticks run.</summary>
        public int Advance(double realSeconds)
        {
            int steps = Stepper.Advance(realSeconds);
            for (int i = 0; i < steps; i++)
                StepOnce();
            return steps;
        }

        /// <summary>Runs exactly one tick now, ignoring real time. Useful for tests, replays and servers that own their clock.</summary>
        public void StepOnce()
        {
            long tick = Tick;
            _simulation.Step(tick, _queue.TakeFrame());
            Tick = tick + 1;
            Stepped?.Invoke(tick);
        }
    }
}
