# Guide: using Tickwright in Unity

Tickwright's libraries target .NET Standard 2.1 and are written in C# 9, the newest language version Unity's compiler accepts. They have no dependencies beyond the base class library and `System.Numerics`, which Unity provides.

**Status:** the libraries are compiled in CI against the same limits Unity uses (netstandard2.1, C# 9). They have not yet been tested inside a Unity editor or player build by this project. Reports are welcome; IL2CPP and code stripping are the areas most worth checking.

## Option A: DLLs

```bash
dotnet build -c Release
```

Copy `src/*/bin/Release/netstandard2.1/Tickwright.*.dll` (and the matching `.xml` files for IntelliSense) into `Assets/Plugins/Tickwright/`.

## Option B: source

Copy the `src/Tickwright.*` folders (the `.cs` files) and `src/Shared/IsExternalInit.cs` into your project, adding an assembly definition per folder that references the one below it. Keep exactly one copy of `IsExternalInit` per assembly, or Unity will warn about duplicates.

## Vectors

Tickwright uses `System.Numerics.Vector3`. Convert at the boundary:

```csharp
static System.Numerics.Vector3 ToNumerics(UnityEngine.Vector3 v) => new(v.x, v.y, v.z);
static UnityEngine.Vector3 ToUnity(System.Numerics.Vector3 v) => new(v.X, v.Y, v.Z);
```

## Where things go

- Run `AuthorityHost.Advance(Time.unscaledDeltaTime)` from one `MonoBehaviour.Update` (not `FixedUpdate`: Tickwright does its own fixed stepping, at a rate independent of Unity's physics rate).
- Keep your `IAuthoritativeSimulation` free of `UnityEngine` types so it can run on a headless server and in plain `dotnet test`.
- Interpolate rendering with `host.Stepper.Alpha`.
