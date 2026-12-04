using System.Collections.Generic;

namespace Tickwright.Networking
{
    /// <summary>
    /// The only door a client has into the simulation. Offline it is a <see cref="LoopbackEndpoint{TIntent, TSnapshot, TEvent}"/>
    /// in the same process; online it is your transport's connection. Client code should not care which.
    /// </summary>
    /// <typeparam name="TIntent">What the client asks for each tick.</typeparam>
    /// <typeparam name="TSnapshot">What the client may know about the world at a tick.</typeparam>
    /// <typeparam name="TEvent">Facts the simulation decided, for presentation (hits, pickups).</typeparam>
    public interface ISimEndpoint<TIntent, TSnapshot, TEvent>
    {
        /// <summary>The participant this endpoint is bound to.</summary>
        string ParticipantId { get; }

        /// <summary>The newest snapshot received. Valid until the next update.</summary>
        TSnapshot Latest { get; }

        /// <summary>Server tick of <see cref="Latest"/>.</summary>
        long ServerTick { get; }

        /// <summary>Highest sequence number the authority has accepted from this client.</summary>
        int LastAcceptedSequence { get; }

        /// <summary>Sends one intent envelope.</summary>
        SendResult Send(in IntentEnvelope<TIntent> envelope);

        /// <summary>Moves every event addressed to this client into <paramref name="into"/>.</summary>
        void DrainEvents(List<TEvent> into);
    }
}
