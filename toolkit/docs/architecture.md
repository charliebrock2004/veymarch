# Architecture

## Principles

1. **The simulation is the only author of state.** Clients send intents; the authority decides. Presentation reacts to facts (events, snapshots), never the reverse.
2. **Fixed ticks, not frame time.** Rules run at a fixed rate. Real time is converted to whole ticks at the edge (`FixedStepper`), so the rules never see a variable `dt`.
3. **Deterministic order.** Anything iterated during a tick is iterated in a defined order (join order for participants). Dictionaries and arrival order never decide outcomes.
4. **Bounded memory.** Event logs, rewind buffers, reconcilers and snapshot buffers have fixed capacities and say what they drop.
5. **Engine and transport independence.** No package references Unity, Godot, a socket library or a serializer. You bring those.

## Package graph

```mermaid
graph LR
    Core["Tickwright.Core<br/>TickRate · FixedStepper · DeterministicRandom<br/>Scatter · BoundedEventLog · StateHasher"]
    Authority["Tickwright.Authority<br/>AuthorityHost · IntentQueue · MovementValidator<br/>BlockerSet · RewindBuffer · InterestFilter"]
    Networking["Tickwright.Networking<br/>IntentEnvelope · ISimEndpoint · LoopbackEndpoint<br/>SendClock · Reconciler · SnapshotBuffer · SimulatedLink"]
    Diagnostics["Tickwright.Diagnostics<br/>RollingTimings · TimingHistogram<br/>RecordingSimulation · ReplayVerifier"]
    Authority --> Core
    Networking --> Authority
    Diagnostics --> Authority
```

References point one way only. Nothing depends on Networking or Diagnostics, so a single-player or lockstep game can use Core and Authority alone.

## One tick on the authority

```mermaid
sequenceDiagram
    participant Frame as Game loop (any fps)
    participant Host as AuthorityHost
    participant Queue as IntentQueue
    participant Sim as Your IAuthoritativeSimulation
    Frame->>Host: Submit(participant, intent) (any time)
    Host->>Queue: Submit (merged if two arrive in one tick)
    Frame->>Host: Advance(frameSeconds)
    Host->>Host: FixedStepper: how many whole ticks are due (max N)
    loop each due tick
        Host->>Queue: TakeFrame()
        Queue-->>Host: one slot per participant, join order
        Host->>Sim: Step(tick, frame)
        Host-->>Frame: Stepped(tick) event (snapshots, endpoints)
    end
```

## Client and server

```mermaid
sequenceDiagram
    participant C as Client
    participant L as Transport (LoopbackEndpoint, or yours)
    participant S as Authority
    C->>C: predict own movement (zero latency)
    C->>C: Reconciler.Record(seq, predicted)
    C->>L: IntentEnvelope(protocol, seq, lastServerTick, intent)
    L->>L: refuse wrong protocol, stale or replayed seq
    L->>S: Submit(bound participant, intent)
    S->>S: MovementValidator.Validate(claim)
    S-->>L: snapshot (interest-filtered) + last applied seq
    L-->>C: snapshot
    C->>C: Reconciler.Check(appliedSeq, serverPosition): none, smooth or snap
    C->>C: SnapshotBuffer: draw other players slightly in the past
```

The envelope carries no participant id. The transport binds a connection to a participant at join, so a client cannot speak for another body.

## Where each piece came from

Tickwright was extracted from the pure C# simulation of the *Veyrmarch* game and generalised:

| Tickwright | Origin in Veyrmarch | Change |
| --- | --- | --- |
| `FixedStepper` | `EmbeddedHost.Advance` | Separated from the host; any rate; `Reset`, `TotalSteps` |
| `IntentQueue`, `AuthorityHost` | `WorldSimulation.Submit`/`Step`, `PlayerIntent.Merge` | Generic intent type; merge delegate; leave support |
| `MovementValidator`, `MovementLimits` | `Movement.RefillBank`/`ValidateClaim`, `MoveTuning` | Generic over `Vector3`; verdict enum; no game body type |
| `BlockerSet` | `WorldGeometry`, `BlockVolume` | Gate state is a predicate, not game flags |
| `RewindBuffer` | `HurtboxHistory` | Generic value; O(1) lookup; refuses time going backwards |
| `InterestFilter` | `Authority.Relevant`, `Snapshots.Build` | Generic selection |
| `LoopbackEndpoint`, `ISimEndpoint` | `EmbeddedHost`, `ISimEndpoint` | Generic; adds stale-sequence refusal; event cap |
| `SendClock` | `IntentSender.Due` | Any rate |
| `Reconciler` | `Reconciler` | Unchanged behaviour, public API tidied |
| `BoundedEventLog` | `SimEventLog` | Generic |
| `DeterministicRandom`, `Scatter` | `Scatter.Next`, `Scatter.Grid` | Generator made public; unbiased integer ranges; cell-indexed grid |
| `RollingTimings`, `TimingHistogram` | `FrameStats`, `FrameHistogram` | Configurable budget and bucket width |
| `StateHasher`, `SnapshotBuffer`, `SimulatedLink`, `RecordingSimulation`, `ReplayVerifier` | — | New, designed for this toolkit |
