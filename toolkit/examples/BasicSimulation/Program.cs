// BasicSimulation: a fixed-step world driven by an irregular frame clock.
//
// Balls bounce in a box. Rendering frames arrive at uneven intervals (as they do on real hardware);
// FixedStepper turns them into exact 30 Hz ticks. Because the simulation only ever sees whole ticks
// and seeded random numbers, two runs with the same seed end in the same state, even though their
// frame timings differ. The program proves it by hashing the final state of both runs.
using System.Diagnostics;
using Tickwright;
using Tickwright.Diagnostics;

const ulong WorldSeed = 2026;
var rate = new TickRate(30);

var (hashA, ticksA, timings) = Run(WorldSeed, frameSeed: 1);
var (hashB, ticksB, _) = Run(WorldSeed, frameSeed: 99);

Console.WriteLine($"Run A: {ticksA} ticks, final state {hashA:x16}");
Console.WriteLine($"Run B: {ticksB} ticks, final state {hashB:x16}");
Console.WriteLine($"Tick cost: median {timings.Median:0.000} ms, p95 {timings.P95:0.000} ms, max {timings.Max:0.000} ms");

if (ticksA != ticksB || hashA != hashB)
{
    Console.WriteLine("FAIL: the runs diverged.");
    return 1;
}
Console.WriteLine("OK: different frame timings, identical simulation.");
return 0;

(ulong Hash, long Ticks, RollingTimings Timings) Run(ulong worldSeed, ulong frameSeed)
{
    var world = new BallWorld(worldSeed, count: 200);
    var stepper = new FixedStepper(rate);
    var frames = new DeterministicRandom(frameSeed);
    var timings = new RollingTimings(capacity: 1024, budgetMs: 1);
    var stopwatch = new Stopwatch();

    // Ten simulated seconds of frames between 4 ms and 40 ms long. The last frame is trimmed so
    // both runs cover exactly ten seconds of real time.
    double elapsed = 0;
    while (elapsed < 10.0)
    {
        double frame = Math.Min(frames.Range(0.004f, 0.040f), 10.0 - elapsed);
        elapsed += frame;
        int steps = stepper.Advance(frame);
        for (int i = 0; i < steps; i++)
        {
            stopwatch.Restart();
            world.Step(rate.DeltaTime);
            timings.Add((float)stopwatch.Elapsed.TotalMilliseconds);
        }
        // A renderer would draw here, blending the last two states by stepper.Alpha.
    }
    return (world.Hash(), stepper.TotalSteps, timings);
}

/// <summary>Balls under gravity in a 20 m box. All state lives in arrays of floats.</summary>
sealed class BallWorld
{
    const float Size = 20f;
    const float Gravity = -9.81f;
    readonly float[] _x, _y, _vx, _vy;

    public BallWorld(ulong seed, int count)
    {
        var random = new DeterministicRandom(seed);
        _x = new float[count];
        _y = new float[count];
        _vx = new float[count];
        _vy = new float[count];
        for (int i = 0; i < count; i++)
        {
            _x[i] = random.Range(0f, Size);
            _y[i] = random.Range(0f, Size);
            _vx[i] = random.Range(-5f, 5f);
            _vy[i] = random.Range(-5f, 5f);
        }
    }

    public void Step(float dt)
    {
        for (int i = 0; i < _x.Length; i++)
        {
            _vy[i] += Gravity * dt;
            _x[i] += _vx[i] * dt;
            _y[i] += _vy[i] * dt;
            if (_x[i] < 0f || _x[i] > Size)
            {
                _vx[i] = -_vx[i] * 0.9f;
                _x[i] = Math.Clamp(_x[i], 0f, Size);
            }
            if (_y[i] < 0f)
            {
                _vy[i] = -_vy[i] * 0.8f;
                _y[i] = 0f;
            }
        }
    }

    public ulong Hash()
    {
        var hasher = new StateHasher();
        for (int i = 0; i < _x.Length; i++)
            hasher.Add(_x[i]).Add(_y[i]).Add(_vx[i]).Add(_vy[i]);
        return hasher.Value;
    }
}
