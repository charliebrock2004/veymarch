# Guide: bring your own transport

Tickwright does not open sockets. It defines what crosses the wire and gives you an in-process implementation to develop and test against. Plugging in a real transport (raw UDP, LiteNetLib, ENet, WebSockets, Steam networking, Unity Transport) means writing two small adapters.

## The contract

- **Client to server:** `IntentEnvelope<TIntent>` (protocol version, sequence number, last server tick seen, intent).
- **Server to client:** your snapshot type (what this player may see) and your event type (facts for presentation).
- **Client-side API:** `ISimEndpoint<TIntent, TSnapshot, TEvent>`.

## Server side

When a connection authenticates, bind it to one participant id and call `host.Join(id)`. For each envelope received on that connection:

1. Refuse it if `Protocol` differs from your build's version.
2. Refuse it if `Sequence` is not greater than the last one you accepted from that connection (duplicates and replays).
3. Call `host.Submit(boundId, envelope.Intent)`. Never read a participant id from the message.

After `host.Stepped`, build each player's snapshot (use `InterestFilter` to leave out what they should not see), include the last sequence you accepted from them, and send it.

`LoopbackEndpoint` implements exactly these rules in process; read it as a reference implementation.

## Client side

Implement `ISimEndpoint` over your connection: `Send` serialises the envelope; incoming snapshots update `Latest`, `ServerTick` and `LastAcceptedSequence`; incoming events go into a queue drained by `DrainEvents`. Then:

- pace sends with `SendClock`;
- record each predicted position with `Reconciler.Record(sequence, position)` and correct with `Reconciler.Check(snapshotAppliedSequence, serverPosition)`;
- draw other players from a `SnapshotBuffer` at `serverTime - interpolationDelay`.

## Serialisation

Use any serializer. Keep intents small: a quantised direction, a few button bits and, if you use claims, a position. Increment your protocol version whenever the layout changes.

## Testing networked code

`SimulatedLink<T>` stands in for the network in tests: seeded latency, jitter and loss, ordered or unordered. A test with a given seed sees the same network every run, so a flaky netcode bug becomes a reproducible one. See [`EndToEndTests`](../../tests/Tickwright.Integration.Tests/EndToEndTests.cs).
