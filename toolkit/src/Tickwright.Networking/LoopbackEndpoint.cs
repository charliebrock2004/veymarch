using System;
using System.Collections.Generic;
using Tickwright.Authority;

namespace Tickwright.Networking
{
    /// <summary>Builds the snapshot one participant may see after a tick.</summary>
    /// <param name="participantId">The viewer.</param>
    /// <param name="serverTick">The next tick to run, that is, how many ticks have completed.</param>
    public delegate TSnapshot SnapshotBuilder<TSnapshot>(string participantId, long serverTick);

    /// <summary>
    /// An in-process <see cref="ISimEndpoint{TIntent, TSnapshot, TEvent}"/> bound to an
    /// <see cref="AuthorityHost{TIntent}"/>. Use it for offline play, listen servers and tests: the
    /// client talks to the authority through exactly the same contract it would use over a network.
    /// </summary>
    /// <remarks>
    /// The endpoint refuses envelopes with the wrong protocol version, envelopes whose sequence number
    /// is not newer than the last accepted one, and envelopes for a participant that left. Server code
    /// pushes events to the client with <see cref="Deliver"/>; at most <see cref="BoundedEventLog{T}.Capacity"/>
    /// undrained events are kept. Dispose it to stop refreshing snapshots.
    /// </remarks>
    public sealed class LoopbackEndpoint<TIntent, TSnapshot, TEvent> : ISimEndpoint<TIntent, TSnapshot, TEvent>, IDisposable
    {
        readonly AuthorityHost<TIntent> _host;
        readonly SnapshotBuilder<TSnapshot> _build;
        readonly BoundedEventLog<TEvent> _events;
        readonly int _protocol;
        bool _disposed;

        /// <summary>Creates an endpoint for a participant that has already joined <paramref name="host"/>.</summary>
        public LoopbackEndpoint(AuthorityHost<TIntent> host, string participantId, int protocolVersion, SnapshotBuilder<TSnapshot> buildSnapshot, int eventCapacity = BoundedEventLog<TEvent>.DefaultCapacity)
        {
            _host = host ?? throw new ArgumentNullException(nameof(host));
            _build = buildSnapshot ?? throw new ArgumentNullException(nameof(buildSnapshot));
            if (string.IsNullOrEmpty(participantId))
                throw new ArgumentException("A participant id is required.", nameof(participantId));
            bool joined = false;
            foreach (var id in host.Participants)
                joined |= string.Equals(id, participantId, StringComparison.Ordinal);
            if (!joined)
                throw new ArgumentException("Participant " + participantId + " has not joined the host.", nameof(participantId));
            ParticipantId = participantId;
            _protocol = protocolVersion;
            _events = new BoundedEventLog<TEvent>(eventCapacity);
            Latest = _build(participantId, host.Tick);
            ServerTick = host.Tick;
            _host.Stepped += OnStepped;
        }

        /// <inheritdoc />
        public string ParticipantId { get; }

        /// <inheritdoc />
        public TSnapshot Latest { get; private set; }

        /// <inheritdoc />
        public long ServerTick { get; private set; }

        /// <inheritdoc />
        public int LastAcceptedSequence { get; private set; }

        /// <summary>Events dropped because the client did not drain them.</summary>
        public long DroppedEvents => _events.Dropped;

        /// <inheritdoc />
        public SendResult Send(in IntentEnvelope<TIntent> envelope)
        {
            if (envelope.Protocol != _protocol)
                return SendResult.ProtocolMismatch;
            if (envelope.Sequence <= LastAcceptedSequence)
                return SendResult.StaleSequence;
            if (_disposed || !_host.Submit(ParticipantId, envelope.Intent))
                return SendResult.NotJoined;
            LastAcceptedSequence = envelope.Sequence;
            return SendResult.Accepted;
        }

        /// <summary>Server side: queues an event for this client.</summary>
        public void Deliver(in TEvent item) => _events.Add(item);

        /// <inheritdoc />
        public void DrainEvents(List<TEvent> into) => _events.DrainInto(into);

        /// <summary>Stops listening to the host.</summary>
        public void Dispose()
        {
            if (_disposed)
                return;
            _disposed = true;
            _host.Stepped -= OnStepped;
        }

        void OnStepped(long tick)
        {
            ServerTick = tick + 1;
            Latest = _build(ParticipantId, ServerTick);
        }
    }
}
