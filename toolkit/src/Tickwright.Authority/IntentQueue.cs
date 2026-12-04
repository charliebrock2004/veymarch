using System;
using System.Collections.Generic;

namespace Tickwright.Authority
{
    /// <summary>Combines two intents from the same participant that arrived before one tick ran.</summary>
    /// <param name="older">The intent already queued.</param>
    /// <param name="newer">The intent that just arrived.</param>
    /// <returns>The single intent the tick should apply.</returns>
    public delegate TIntent IntentMerge<TIntent>(TIntent older, TIntent newer);

    /// <summary>One participant's slot in an tick's intent frame (see <see cref="IntentQueue{TIntent}.TakeFrame"/>).</summary>
    public readonly struct ParticipantIntent<TIntent>
    {
        /// <summary>Creates a slot.</summary>
        public ParticipantIntent(string participantId, TIntent intent, bool received)
        {
            ParticipantId = participantId;
            Intent = intent;
            Received = received;
        }

        /// <summary>The participant this slot belongs to.</summary>
        public string ParticipantId { get; }

        /// <summary>The intent to apply. <c>default</c> when <see cref="Received"/> is false.</summary>
        public TIntent Intent { get; }

        /// <summary>False when nothing arrived from this participant for the tick.</summary>
        public bool Received { get; }
    }

    /// <summary>
    /// Collects player intents between ticks and hands them out in a fixed order.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Participants are visited in join order, never in arrival order or dictionary order. The same
    /// joins and the same intents therefore always produce the same tick, which is what makes a
    /// simulation replayable.
    /// </para>
    /// <para>
    /// When two intents from one participant arrive before a tick, the merge function decides what
    /// survives. The usual rule is "latest movement wins, button presses from both are kept", so a
    /// quick tap between two ticks is never lost. Without a merge function, the newer intent replaces
    /// the older one. Not thread-safe: submit from the thread that steps the simulation.
    /// </para>
    /// </remarks>
    public sealed class IntentQueue<TIntent>
    {
        readonly List<string> _order = new List<string>();
        readonly Dictionary<string, int> _index = new Dictionary<string, int>(StringComparer.Ordinal);
        readonly List<ParticipantIntent<TIntent>> _frame = new List<ParticipantIntent<TIntent>>();
        TIntent[] _pending = new TIntent[4];
        bool[] _has = new bool[4];
        readonly IntentMerge<TIntent>? _merge;

        /// <summary>Creates a queue. <paramref name="merge"/> may be null to keep only the newest intent.</summary>
        public IntentQueue(IntentMerge<TIntent>? merge = null)
        {
            _merge = merge;
        }

        /// <summary>Participants in join order.</summary>
        public IReadOnlyList<string> Participants => _order;

        /// <summary>True when <paramref name="participantId"/> has joined and not left.</summary>
        public bool Contains(string participantId) => participantId != null && _index.ContainsKey(participantId);

        /// <summary>Adds a participant at the end of the order. Returns false if already present.</summary>
        public bool Join(string participantId)
        {
            if (string.IsNullOrEmpty(participantId))
                throw new ArgumentException("A participant needs a non-empty id.", nameof(participantId));
            if (_index.ContainsKey(participantId))
                return false;
            if (_order.Count == _pending.Length)
            {
                Array.Resize(ref _pending, _pending.Length * 2);
                Array.Resize(ref _has, _has.Length * 2);
            }
            _index[participantId] = _order.Count;
            _order.Add(participantId);
            return true;
        }

        /// <summary>Removes a participant and any intent it had queued. Later participants keep their relative order.</summary>
        public bool Leave(string participantId)
        {
            if (participantId == null || !_index.TryGetValue(participantId, out int at))
                return false;
            _order.RemoveAt(at);
            _index.Remove(participantId);
            for (int i = at; i < _order.Count; i++)
            {
                _index[_order[i]] = i;
                _pending[i] = _pending[i + 1];
                _has[i] = _has[i + 1];
            }
            _pending[_order.Count] = default!;
            _has[_order.Count] = false;
            return true;
        }

        /// <summary>
        /// Queues an intent for the next tick. Returns false, and queues nothing, when the participant
        /// has not joined: an authority must never let a message speak for an unknown body.
        /// </summary>
        public bool Submit(string participantId, TIntent intent)
        {
            if (participantId == null || !_index.TryGetValue(participantId, out int at))
                return false;
            _pending[at] = _has[at] && _merge != null ? _merge(_pending[at], intent) : intent;
            _has[at] = true;
            return true;
        }

        /// <summary>
        /// Returns one slot per participant, in join order, and clears the queue for the next tick.
        /// The returned list is reused by the next call; copy anything you keep.
        /// </summary>
        public IReadOnlyList<ParticipantIntent<TIntent>> TakeFrame()
        {
            _frame.Clear();
            for (int i = 0; i < _order.Count; i++)
            {
                _frame.Add(new ParticipantIntent<TIntent>(_order[i], _has[i] ? _pending[i] : default!, _has[i]));
                _pending[i] = default!;
                _has[i] = false;
            }
            return _frame;
        }
    }
}
