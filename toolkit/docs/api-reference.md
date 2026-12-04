# API reference

Every public type and member carries XML documentation, shipped inside each package, so your IDE shows it on hover. This page is the map. (A generated HTML reference, for example with DocFX, is on the roadmap.)

## Tickwright.Core (namespace `Tickwright`)

| Type | Purpose | Key members |
| --- | --- | --- |
| `TickRate` | A fixed rate, 1–1000 Hz | `TicksPerSecond`, `TickSeconds`, `DeltaTime`, `ToSeconds`, `ToTicks` |
| `FixedStepper` | Frame time to whole ticks, with a per-call cap | `Advance(seconds) → int`, `Alpha`, `DroppedSeconds`, `TotalSteps`, `Reset()` |
| `DeterministicRandom` | Seeded xorshift64 (struct; copying forks it) | `NextUInt64`, `NextFloat`, `NextDouble`, `Range(int,int)`, `Range(float,float)`, `Chance`, `State` |
| `Scatter` / `ScatterPoint` | Seeded jittered-grid placement | `JitteredGrid(seed, minX, minZ, maxX, maxZ, spacing, jitter, keep?)` |
| `BoundedEventLog<T>` | Capped append-and-drain list | `Add`, `DrainInto`, `Peek`, `Clear`, `Count`, `Dropped`, `Capacity` |
| `StateHasher` | 64-bit FNV-1a over values, bit-exact floats | `Add(int/long/ulong/bool/float/double/string)`, `Value`, `Reset()` |

## Tickwright.Authority (namespace `Tickwright.Authority`)

| Type | Purpose | Key members |
| --- | --- | --- |
| `IAuthoritativeSimulation<TIntent>` | Your rules | `Step(tick, intents)`, `OnJoin`, `OnLeave` |
| `AuthorityHost<TIntent>` | Runs the rules at a fixed rate | `Join`, `Leave`, `Submit`, `Advance(seconds)`, `StepOnce()`, `Tick`, `Stepper`, `Participants`, `Stepped` event |
| `IntentQueue<TIntent>` | Per-tick intents in join order | `Join`, `Leave`, `Submit`, `TakeFrame`, `Participants`, `Contains` |
| `IntentMerge<TIntent>` | Delegate: combine two intents in one tick | `(older, newer) → merged` |
| `ParticipantIntent<TIntent>` | One slot in a frame | `ParticipantId`, `Intent`, `Received` |
| `MovementLimits` | Speed, burst, teleport, fall, jump limits | `Rate`, `MaxSpeed`, `BurstSpeed`, `TeleportDistance`, `ClaimSlack`, `BankSeconds`, `TerminalFallSpeed`, `JumpVelocity`, `Gravity`, `ClimbSlack`, `JumpApex` |
| `MovementBudget` | Per-body validator state | `Bank`, `Ascent` |
| `MovementValidator` | Checks claimed positions | `Refill(ref budget, limits, bursting, speedScale)`, `Validate(ref budget, current, claim, limits, blocker?) → MoveCheck` |
| `MoveCheck`, `MoveVerdict` | Validation result | `Accepted`, `Verdict`, `Position` |
| `IMovementBlocker` | Anything that blocks a path | `Blocks(from, to)` |
| `BlockerSet`, `RectBlocker` | Ground-plane walls and gates | `Add(id, minX, minZ, maxX, maxZ, isClosed?)`, `Blocks`, `Contains`, `Intersects`, `IsClosed` |
| `RewindBuffer<T>` | Last N ticks of a value, for lag compensation | `Record(tick, value)`, `TryGet(tick, out value)`, `LatestTick`, `Clear` |
| `InterestFilter` | Radius relevance on X/Z | `Relevant(viewer, other)`, `Select(viewer, items, positionOf, into, isViewer?)` |

## Tickwright.Networking (namespace `Tickwright.Networking`)

| Type | Purpose | Key members |
| --- | --- | --- |
| `IntentEnvelope<TIntent>` | Client-to-server message | `Protocol`, `Sequence`, `ClientTick`, `Intent` |
| `SendResult` | Outcome of a send | `Accepted`, `ProtocolMismatch`, `StaleSequence`, `NotJoined` |
| `ISimEndpoint<TIntent,TSnapshot,TEvent>` | Client's door into the simulation | `ParticipantId`, `Latest`, `ServerTick`, `LastAcceptedSequence`, `Send`, `DrainEvents` |
| `LoopbackEndpoint<TIntent,TSnapshot,TEvent>` | In-process endpoint bound to an `AuthorityHost` | constructor `(host, participantId, protocolVersion, buildSnapshot, eventCapacity)`, `Deliver`, `DroppedEvents`, `Dispose` |
| `SnapshotBuilder<TSnapshot>` | Delegate: build a viewer's snapshot | `(participantId, serverTick) → snapshot` |
| `SendClock` | Client send pacing | `Due(frameSeconds) → bool` |
| `Reconciler`, `Correction`, `CorrectionKind` | Prediction correction | `Record`, `TryGetClaim`, `Check(appliedSeq, serverPos)`, `Refused(predicted, server)`, `IgnoreDistance`, `SnapDistance` |
| `SnapshotBuffer<T>` | Entity interpolation | `Add(time, value)`, `TrySample(renderTime, out from, out to, out t)` |
| `SimulatedLink<T>`, `LinkConditions` | Deterministic fake network | `Send(message, now)`, `Receive(now, into)`, `Sent`, `Lost`, `Delivered`, `InFlight`; `Latency`, `Jitter`, `Loss`, `Ordered`, `Perfect` |

## Tickwright.Diagnostics (namespace `Tickwright.Diagnostics`)

| Type | Purpose | Key members |
| --- | --- | --- |
| `RollingTimings` | Stats over the last N durations | `Add(ms)`, `Median`, `P95`, `Percentile`, `Max`, `Mean`, `OverBudgetShare`, `Total`, `OverBudgetTotal` |
| `TimingHistogram` | Whole-session histogram | `Add(ms)`, `Percentile`, `MeanMs`, `CountAbove`, `Count` |
| `RecordingSimulation<TIntent>` | Records joins, leaves, intents and state hashes | constructor `(inner, hashState)`, `Ticks` |
| `RecordedTick<TIntent>`, `MembershipChange` | One recorded tick | `Tick`, `Membership`, `Intents`, `Hash` |
| `ReplayVerifier`, `ReplayReport` | Replays and compares | `Verify(recording, fresh, hashState)`; `Matched`, `DivergedAtTick`, `TicksCompared`, `ExpectedHash`, `ActualHash` |
