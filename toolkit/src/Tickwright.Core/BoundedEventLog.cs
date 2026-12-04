using System;
using System.Collections.Generic;

namespace Tickwright
{
    /// <summary>
    /// An append-only list of events with a hard cap. A simulation adds facts ("hit", "item granted")
    /// during a tick and a host drains them afterwards, so nothing is read twice.
    /// </summary>
    /// <remarks>
    /// When the cap is reached, new events are counted in <see cref="Dropped"/> and discarded, so a
    /// host that forgets to drain cannot grow memory without bound. Not thread-safe.
    /// </remarks>
    /// <typeparam name="T">The event type. Small structs avoid allocation.</typeparam>
    public sealed class BoundedEventLog<T>
    {
        /// <summary>The default capacity.</summary>
        public const int DefaultCapacity = 4096;

        readonly List<T> _events;

        /// <summary>Creates a log holding at most <paramref name="capacity"/> undrained events.</summary>
        public BoundedEventLog(int capacity = DefaultCapacity)
        {
            if (capacity < 1)
                throw new ArgumentOutOfRangeException(nameof(capacity), capacity, "Capacity must be at least 1.");
            Capacity = capacity;
            _events = new List<T>(Math.Min(capacity, 64));
        }

        /// <summary>The most events held before new ones are dropped.</summary>
        public int Capacity { get; }

        /// <summary>Events waiting to be drained.</summary>
        public int Count => _events.Count;

        /// <summary>Events discarded because the log was full. Never reset by draining.</summary>
        public long Dropped { get; private set; }

        /// <summary>Appends an event, or counts it as dropped when the log is full.</summary>
        /// <returns>True when the event was stored.</returns>
        public bool Add(in T item)
        {
            if (_events.Count >= Capacity)
            {
                Dropped++;
                return false;
            }
            _events.Add(item);
            return true;
        }

        /// <summary>Moves every waiting event into <paramref name="into"/> and empties the log.</summary>
        public void DrainInto(ICollection<T> into)
        {
            if (into == null)
                throw new ArgumentNullException(nameof(into));
            if (into is List<T> list)
            {
                list.AddRange(_events);
            }
            else
            {
                foreach (var item in _events)
                    into.Add(item);
            }
            _events.Clear();
        }

        /// <summary>The waiting events, without draining them. Valid until the next change.</summary>
        public IReadOnlyList<T> Peek() => _events;

        /// <summary>Discards waiting events without counting them as dropped.</summary>
        public void Clear() => _events.Clear();
    }
}
