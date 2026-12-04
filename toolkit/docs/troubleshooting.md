# Troubleshooting

**My honest client is refused with `Speed`.**
`MaxSpeed` must be at least the fastest legal sustained speed, including sprint and buffs. Call `Refill` every tick for every body, even when no claim arrived; otherwise late packets look like speed. If you pass `speedScale`, make sure the server's value matches what the client used. Bursts (dashes) need `bursting: true` on the server for those ticks.

**Every claim after one refusal is refused too.**
That is expected: the server kept the old position, so each later claim is measured from there. The client must snap back to the server position (see `Reconciler` or the QuickStart's one-line check).

**Jumping is refused with `Climb`.**
`JumpVelocity` and `Gravity` must match the client's jump. Rising faster than the horizontal distance moved (steeper than 45°) spends the jump budget; walking up stairs uses `ClimbSlack`. Increase `ClimbSlack` for taller steps.

**`Advance` returns 0 on most frames.**
Normal at high frame rates: at 20 Hz and 144 fps, a tick is due about every seventh frame. Interpolate with `Stepper.Alpha`.

**`DroppedSeconds` keeps growing.**
Frames are longer than `maxStepsPerAdvance` ticks. Either the game is stalling (debugger, loading) or a tick costs too much; measure with `RollingTimings`.

**My replay diverges.**
Look at the tick in `report.DivergedAtTick`. Common causes: iterating a `Dictionary`, reading the clock inside `Step`, state that is not included in the hash in the recorded run but affects later ticks, or mutable intents changed after submission. See [determinism and replay](guides/determinism-and-replay.md).

**`LoopbackEndpoint` constructor throws "has not joined".**
Call `host.Join(id)` before creating the endpoint.

**Unity reports duplicate `IsExternalInit`.**
Keep exactly one copy per assembly when using source; with the DLLs the type is internal and does not clash.

Still stuck? See [SUPPORT.md](../SUPPORT.md).
