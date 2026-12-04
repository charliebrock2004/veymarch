namespace Tickwright.Networking
{
    /// <summary>
    /// Client-side pacing: tells a render loop running at any frame rate when to send the next intent,
    /// so the client sends about one per server tick. A long frame still sends only once, and the
    /// backlog is capped, so a client that stalls does not then flood the server.
    /// </summary>
    public sealed class SendClock
    {
        const double Epsilon = 1e-9;
        double _accumulator;

        /// <summary>Creates a clock for the authority's tick rate.</summary>
        public SendClock(TickRate rate)
        {
            Rate = rate;
        }

        /// <summary>The tick rate sends are paced to.</summary>
        public TickRate Rate { get; }

        /// <summary>Adds the frame's duration. True when an intent should be sent this frame.</summary>
        public bool Due(double frameSeconds)
        {
            if (double.IsNaN(frameSeconds) || double.IsInfinity(frameSeconds) || frameSeconds < 0)
                frameSeconds = 0;
            double tick = Rate.TickSeconds;
            _accumulator += frameSeconds;
            if (_accumulator + Epsilon < tick)
                return false;
            _accumulator -= tick;
            if (_accumulator > tick * 2)
                _accumulator = tick;
            return true;
        }
    }
}
