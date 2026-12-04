# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x previews | Yes, latest preview only |

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Use GitHub's private vulnerability reporting: on the repository, open **Security → Report a vulnerability**. Include what you found, how to reproduce it, and the impact you expect. You will get an acknowledgement within seven days and a plan within thirty. We will credit you in the advisory unless you prefer otherwise.

## What counts

Tickwright is a library that runs inside your game server and client. Relevant reports include:

- a way to make `MovementValidator` accept movement its documentation says it refuses;
- a way for an envelope to be applied for a participant other than the one its connection is bound to, or to bypass protocol or sequence checks in `LoopbackEndpoint`;
- unbounded memory or CPU growth from inputs a remote player controls (for example through `IntentQueue`, `BoundedEventLog` or `SnapshotBuffer`);
- crashes from malformed values (NaN, infinity, extreme numbers) in public APIs.

Out of scope: `StateHasher` and `DeterministicRandom` are documented as non-cryptographic; collisions or predictability are not vulnerabilities. Anti-cheat gaps the documentation already lists (for example collision with geometry the server does not know about) are feature requests.

## Handling secrets

This repository contains no credentials and needs none to build or test. CI uses no secrets except an optional, environment-protected NuGet key for releases.
