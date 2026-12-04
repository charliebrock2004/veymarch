# Guide: movement validation

Players expect their character to respond instantly, so most action games let the client move its own body and tell the server where it ended up. `MovementValidator` is the server's half of that bargain: it accepts honest claims, including ones bunched up by network jitter, and refuses ones no honest client could make.

## The per-tick pattern

```csharp
// Once per tick for every moving body, whether or not a claim arrived:
MovementValidator.Refill(ref body.Budget, limits, bursting: body.IsDashing, speedScale: body.SlowFactor);

// For each claim that arrived:
var check = MovementValidator.Validate(ref body.Budget, body.Position, claim, limits, walls);
body.Position = check.Position;          // claim when accepted, unchanged when refused
if (!check.Accepted)
    TellClientToSnapBack(check.Verdict, body.Position);
```

Refilling every tick, not only when a claim arrives, lets one late packet legally cover two ticks. The bank cap (`BankSeconds`) stops a client from idling to save up a burst.

## What each verdict means

| Verdict | Refused when | Typical cheat |
| --- | --- | --- |
| `Invalid` | A coordinate is NaN or infinite | Malformed packet |
| `Teleport` | The 3D distance exceeds `TeleportDistance` | Teleport |
| `Speed` | Horizontal distance exceeds the banked budget plus `ClaimSlack` | Speed hack |
| `Fall` | Falling faster than `TerminalFallSpeed` | Rapid descent, map exploits |
| `Climb` | Accumulated steep rise exceeds the jump apex plus `ClimbSlack` | Fly hack |
| `Blocked` | The path crosses a closed blocker | Wall clipping, skipping a locked gate |

## Tuning `MovementLimits`

Set `MaxSpeed` to the fastest *sustained* speed your game allows (sprint plus any haste), not walking speed. Set `BurstSpeed` to your dash or dodge speed and pass `bursting: true` only on ticks when the server agrees a burst is active. `ClaimSlack` absorbs floating-point error and step-ups; it is borrowed from the next tick, so it cannot raise the long-run cap.

The defaults (7 m/s cap, 9 m/s burst, 6 m teleport, 20 Hz) come from a shipped third-person action game and are a reasonable start for human-scale characters measured in metres.

## Walls and gates

```csharp
var walls = new BlockerSet();
walls.Add("castle-wall", minX: 30, minZ: -50, maxX: 31, maxZ: 50);                     // always closed
walls.Add("castle-gate", 30, -2, 31, 2, isClosed: () => !world.Flags.GateOpen);        // opens with game state
```

Blockers are rectangles on the ground plane, from the ground to the sky. A body that starts inside a closed blocker may always leave, so a gate that shuts on a player never traps them. Implement `IMovementBlocker` yourself for other shapes, such as a navmesh or grid lookup.

## Limits

The validator trusts the client's collision with anything the server does not model: small props, terrain height, other players. If your game needs those enforced, check them in your simulation, or run server-side physics. It also does not judge *direction*: a client may move anywhere within its budget. Combine it with your own checks where that matters.
