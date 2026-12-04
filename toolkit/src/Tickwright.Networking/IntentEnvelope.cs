namespace Tickwright.Networking
{
    /// <summary>
    /// What a client sends the authority once per tick: its intent, wrapped with a protocol version,
    /// a sequence number and the last server tick it saw.
    /// </summary>
    /// <remarks>
    /// The envelope deliberately carries no participant id. The authority binds a connection to a
    /// participant when it joins, so a client can never speak for another body by editing a field.
    /// </remarks>
    public readonly struct IntentEnvelope<TIntent>
    {
        /// <summary>Creates an envelope.</summary>
        public IntentEnvelope(int protocol, int sequence, long clientTick, TIntent intent)
        {
            Protocol = protocol;
            Sequence = sequence;
            ClientTick = clientTick;
            Intent = intent;
        }

        /// <summary>Protocol version the client was built with. A mismatch is refused.</summary>
        public int Protocol { get; }

        /// <summary>Rises by one per send. The server echoes the last one it applied so the client can reconcile.</summary>
        public int Sequence { get; }

        /// <summary>Server tick the client last saw. Used for lag compensation; the server clamps it.</summary>
        public long ClientTick { get; }

        /// <summary>The game-specific intent: directions, buttons, an optional position claim.</summary>
        public TIntent Intent { get; }
    }

    /// <summary>The authority's answer to a sent envelope.</summary>
    public enum SendResult
    {
        /// <summary>Queued for the next tick.</summary>
        Accepted,
        /// <summary>The envelope's protocol version does not match the authority's.</summary>
        ProtocolMismatch,
        /// <summary>The sequence number is not newer than one already accepted (a duplicate or replayed packet).</summary>
        StaleSequence,
        /// <summary>The bound participant is not (or no longer) part of the simulation.</summary>
        NotJoined
    }
}
