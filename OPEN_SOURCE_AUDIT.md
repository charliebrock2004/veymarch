# Open-source audit: extracting a developer toolkit from Veyrmarch

Date: 2026-12-04. Branch: `claude/veyrmarch-toolkit-extraction-rodil9`. Auditor: Claude (AI coding agent), working for the repository owner.

**Update 2026-12-04 (after owner approval):** Tickwright now lives in its own repository, [`charliebrock2004/tickwright`](https://github.com/charliebrock2004/tickwright), created from the toolkit files alone with no Veyrmarch history, and licensed under Apache-2.0. Veyrmarch's own visibility, licence and code were not changed. The duplicate `toolkit/` copy was removed from this branch. No live Supabase, Vercel, PeakSwift, Stripe or Gmail system was accessed; everything below comes from the repository contents, its Git history, public package registries and Anthropic's public programme pages.

Companion documents: [Tickwright](https://github.com/charliebrock2004/tickwright) (the extracted toolkit), [`TICKWRIGHT_RELEASE_READINESS.md`](TICKWRIGHT_RELEASE_READINESS.md) (gates, approvals, proposed repository and packages), [`ANTHROPIC_ELIGIBILITY_REPORT.md`](ANTHROPIC_ELIGIBILITY_REPORT.md).

---

## 1. What the repository contains

| Area | Path | Size | Language | Coupling to the game |
| --- | --- | --- | --- | --- |
| Content definitions | `Packages/com.veyrmarch.content` | 1,541 lines | C# 9, netstandard2.1 | Total: items, recipes, bosses, regions, tuning |
| Simulation | `Packages/com.veyrmarch.sim` | 3,933 lines | C# 9 | Mixed: generic stepping, movement validation, rewind and events alongside combat, crafting, bosses, quests, saves |
| Net contract | `Packages/com.veyrmarch.net` | 140 lines | C# 9 | Mostly generic; snapshot fields are game-specific |
| Embedded host | `Packages/com.veyrmarch.server` | 197 lines | C# 9 | Generic fixed-step host bound to `WorldSimulation` |
| Client core | `Packages/com.veyrmarch.clientcore` | 1,114 lines | C# 9 | Mixed: reconciler, send pacing, frame statistics are generic; camera profiles, touch, quality tiers, UI text are game/mobile-specific |
| Unity code | `Assets/_Project/Code` | — | C# (Unity) | Total; never opened in Unity per `README.md` |
| .NET harness | `sim/` | — | MSBuild | Builds the packages, Unity API stubs, test projects |
| Web game | `web/` | Vite, React, Three.js, TypeScript | Total: the playable game |
| Online backend | `web/server/schema.sql` (1,443 lines), `seed.sql`, dev server | PL/pgSQL, Node | Total: Veyrmarch's realm rules |
| Docs | `Docs/` | Design bibles, art direction, programme, evidence screenshots | Total: proprietary design material |

Tests (verified by running them on this branch with the .NET 8 SDK): **134 passing** (`Veyr.Tests.Sim` 98, `Veyr.Tests.Core` 36). The web project has its own Node test suite (not run here; it is outside the extraction scope and needs `npm ci`).

## 2. Architecture assessment

The C# side is well layered. Dependencies point one way (`Content ← Sim ← Net ← Server`, `Client.Core → Net, Sim`), the client never references the server, and `sim/UnityCheck.*` enforces that in the .NET build. The simulation is engine-free, steps at a fixed 20 Hz, applies intents in join order, caps every buffer and treats clients as untrusted. These are exactly the properties a reusable library needs, which is why extraction was possible without rewriting the ideas.

The obstacle to reuse is that the generic mechanisms are interleaved with game rules in the same types: `WorldSimulation` owns both the intent queue and crafting; `ActorBody` carries both a movement budget and eight equipment slots; `MoveTuning` lives in the content package; `SimRates` mixes the tick rate with boss stagger constants. Every reusable part had to be separated from game types, not just renamed.

### Dependency graph (current)

```mermaid
graph LR
    Content[Veyr.Content<br/>game definitions]
    Sim[Veyr.Sim<br/>rules + generic stepping/validation]
    Net[Veyr.Net]
    Server[Veyr.Server<br/>EmbeddedHost]
    ClientCore[Veyr.Client.Core]
    Client[Veyr.Client · Unity]
    App[Veyr.App · Unity]
    Sim --> Content
    Net --> Sim
    Server --> Net
    Server --> Sim
    ClientCore --> Net
    ClientCore --> Sim
    Client --> ClientCore
    App --> Client
    App --> Server
```

### Extraction boundary (implemented)

```mermaid
graph LR
    subgraph Tickwright["charliebrock2004/tickwright (separate repository, no game code)"]
        Core[Tickwright.Core]
        Authority[Tickwright.Authority] --> Core
        Networking[Tickwright.Networking] --> Authority
        Diagnostics[Tickwright.Diagnostics] --> Authority
    end
    subgraph Game["Veyrmarch (unchanged)"]
        VSim[Veyr.Sim] --> VContent[Veyr.Content]
    end
```

There is deliberately **no reference in either direction**. The game still builds and runs from its own code; nothing in the toolkit references the game. A later, optional step is for Veyrmarch to consume the toolkit (section 9).

## 3. Component classification

| Component | Reusable? | Decision |
| --- | --- | --- |
| Fixed-step accumulator with step cap and dropped-time accounting (`EmbeddedHost.Advance`) | Yes, fully | Extracted → `FixedStepper` |
| Intent queue with merge and join-order stepping (`WorldSimulation.Submit/Step`, `PlayerIntent.Merge`) | Yes, after generalising the intent type | Extracted → `IntentQueue<T>`, `AuthorityHost<T>` |
| Movement-claim validation (`Movement.RefillBank/ValidateClaim`) | Yes; the most distinctive part | Extracted → `MovementValidator` |
| Wall/gate blockers (`WorldGeometry`, `BlockVolume`) | Yes, after replacing game flags with a predicate | Extracted → `BlockerSet` |
| Hit rewind history (`HurtboxHistory`) | Yes | Extracted and improved (O(1), refuses backwards time) → `RewindBuffer<T>` |
| Interest radius (`Authority.Relevant`, `Snapshots.Build`) | Yes | Extracted → `InterestFilter` |
| Endpoint contract and loopback host (`ISimEndpoint`, `EmbeddedHost`) | Yes, generic over intent/snapshot/event | Extracted with stale-sequence refusal added → `ISimEndpoint<,,>`, `LoopbackEndpoint<,,>` |
| Client send pacing (`IntentSender.Due`) | Yes | Extracted → `SendClock` |
| Prediction reconciliation (`Reconciler`) | Yes | Extracted → `Reconciler` |
| Event log with cap (`SimEventLog`) | Yes | Extracted → `BoundedEventLog<T>` |
| Seeded scatter and xorshift (`Scatter`) | Yes | Extracted → `DeterministicRandom`, `Scatter` |
| Frame statistics (`FrameStats`, `FrameHistogram`) | Yes | Extracted → `RollingTimings`, `TimingHistogram` |
| Minimal JSON reader/writer (`Json.cs`) | Somewhat; Unity-friendly but a crowded space | Not extracted; low differentiation |
| `PredictionMotor`, `OrbitRig`, `VirtualStick`, `LookDrag`, `SafeArea`, quality tiers, thermal governor | Partly; tied to a third-person mobile game's feel | Not extracted; candidates for a later `Tickwright.Unity`/mobile package if users ask |
| Combat, crafting, inventory, bosses, quests, settlements, death rules, saves | No: game design | Never extracted |
| Content catalogs, tuning numbers, story and world names | No: game IP | Never extracted |
| Unity client, editor tooling, scenes | No | Never extracted |
| Web game, Three.js engine code, audio director | No: game | Never extracted |
| Supabase schema and realm functions | No: game rules and live backend design | Never extracted |

New code written for the toolkit (not present in Veyrmarch): `StateHasher`, `SnapshotBuffer`, `SimulatedLink`, `RecordingSimulation`, `ReplayVerifier`, `TickRate`, `MovementLimits`/`MoveVerdict` API shape.

**Strongest external value:** the movement-claim validator (client-predicted movement with a server-side budget that tolerates jitter and late packets but bounds cheats), together with deterministic record/replay verification and a seeded fake network for testing netcode. These address problems small multiplayer teams commonly struggle with and that are not well covered by a small, dependency-free, engine-neutral C# library.

## 4. Security findings

### 4.1 Secrets and Git history

Method: regular-expression scan of **every commit on every branch (145 commits)** for Supabase secret/service-role keys, JWTs, publishable keys, Stripe keys, AWS keys, GitHub tokens, Slack tokens, private-key blocks, Postgres connection strings with passwords, Google API keys and generic `password/secret/token = "…"` assignments; plus a scan of every file name ever added for `.env`, key and credential files. (Dedicated scanners such as gitleaks could not be downloaded in this environment; running one is listed as a follow-up.)

| Finding | Severity | Detail |
| --- | --- | --- |
| No credentials found | — | No Supabase service-role or secret key, database password, JWT, Stripe, AWS, GitHub or OAuth token in any commit. |
| No Supabase project URL in history | — | No `<ref>.supabase.co` host appears in any commit. `web/.env.example` contains placeholders only. |
| Test fixture "secrets" | Informational | Device keys such as `e2e-fixture-secret-…`, `dev-server-secret-…`, `migrate-secret-…` in tests and fixtures. Not credentials: they only authenticate against throwaway local PGlite databases. |
| Personal email in commit metadata | Low (privacy) | 124 commits carry a personal email address as author. The repository is already public, so it is already exposed; consider GitHub's noreply address for future commits. The toolkit's own files contain no personal data. |

No rotation is required on the evidence available.

### 4.2 Supabase design (from `web/server/schema.sql`; the live database was not inspected)

Strengths: every table has RLS enabled and all privileges revoked from `anon` and `authenticated`; clients can only execute an allow-listed set of `vm_*` functions; all functions are `SECURITY DEFINER` with a fixed `search_path`; internal helpers (`vm_add_item`, `vm_take_item`, `vm_auth`, …) have `EXECUTE` revoked from `public`, `anon` and `authenticated`; device secrets are stored only as SHA-256 hashes; inputs are parameters, not concatenated SQL (no dynamic SQL built from client input was found; `format('%I')` is used only over a fixed table list).

| Finding | Severity | Recommendation |
| --- | --- | --- |
| `vm_register` lets anyone with the public key create unlimited player rows | Medium (resource exhaustion) | Rate-limit per IP at an edge function or gateway, or require Supabase anonymous auth / CAPTCHA before registering; add a periodic purge of players with no characters. |
| No rate limiting on any RPC (heartbeat, craft, gather) beyond game rules | Medium | Add per-player call budgets (a `last_call_at` + token bucket in `vm_players`), or front with an edge function. |
| Realtime channel `vm-<worldId>` is a public broadcast channel (no `private: true`) | Medium (integrity of co-op state) | Anyone holding the world UUID and the public key can join, listen and broadcast. Mob simulation and positions are run by one player's client and relayed, so a modified client or an outsider who learned a world id could inject state. Item grants are still server-checked. Use Supabase private channels with Realtime Authorization policies tied to membership. |
| Mob state is client-authoritative ("one player's phone runs them") | Low–medium (cheating, not data) | Known design trade-off. The server validates loot and boss damage, which limits impact. |
| Device-key model: a 32-byte secret in browser storage is the whole identity | Low | Acceptable for a game without accounts; document that clearing storage without exporting the key loses the profile, and that anyone with the key is that player. |
| Live database not verified | — | The live project may differ from `schema.sql`. Run Supabase's security advisor and compare policies against the file before any wider launch. |

### 4.3 Dependencies

| Scope | Result |
| --- | --- |
| Toolkit (`dotnet list package --vulnerable --include-transitive`) | No vulnerable packages. Libraries have zero package dependencies. |
| Veyrmarch .NET projects | Test-only packages (NUnit, Microsoft.NET.Test.Sdk). No known vulnerabilities reported. |
| Veyrmarch web (`npm audit --package-lock-only`) | 2 findings, both development-only: `ws` 8.0.0–8.22.2 high (GHSA-37g9-w4hg-h9qr, memory exhaustion via pongs; used by the local realm dev server) and `vite` 6.4.4 moderate (GHSA-8g5g-mxqh-grgj, dev-server `fs.deny` bypass). Neither ships to players. Fix with `npm audit fix` in `web/` in a separate game change; not done here to keep this branch from altering the game. |
| Dev realm server | Binds all interfaces with `Access-Control-Allow-Origin: *`. Fine for local use; never expose it publicly. |

### 4.4 Toolkit security posture

No network, file, process or environment access; no credentials; no reflection or dynamic code; all buffers bounded; NaN and infinity handled in every public numeric entry point (tested); participant identity never read from messages. Non-cryptographic hashing and randomness are documented as such.

## 5. Licensing and ownership

| Item | Status |
| --- | --- |
| Veyrmarch repository licence | **None.** The repository is public but unlicensed: all rights reserved. Public visibility grants no reuse rights. |
| Authorship of the C# simulation | Verified 2026-12-04: GitHub's contributor list (anonymous contributors included) shows only the owner's account (134 commits, including 124 made under a local Git name that GitHub links to the owner's account), Claude (46) and the Devin bot (12). The owner confirmed being the sole human author; AI assistants worked under the owner's direction. |
| Toolkit code | Written on this branch for this purpose, derived from the owner's simulation code. Contains no third-party code. |
| Third-party material in Veyrmarch | KayKit and Quaternius models (CC0), ElevenLabs-generated music (ElevenLabs terms, owner's plan), web key art and zone art with **unrecorded provenance** (owner decision D26 open), Cinzel and Alegreya Sans fonts (OFL), npm libraries (MIT/ISC/Apache-2.0). **None of this is in the toolkit.** |
| Toolkit build/test dependencies | .NET SDK (MIT), xUnit (Apache-2.0), Microsoft.NET.Test.Sdk (MIT), coverlet (MIT), reportgenerator (Apache-2.0, CI only). None are redistributed in the packages. |
| Toolkit licence | **Apache-2.0**, chosen by the owner on 2026-12-04 and applied in the Tickwright repository (`LICENSE`, `NOTICE`, `AUTHORS.md`, package metadata). It covers only Tickwright, not Veyrmarch. |

## 6. Files that must never be copied into the public toolkit repository

None of the following was copied into the Tickwright repository, and none should be in future:

- `Assets/**`, `ProjectSettings/**`, `Packages/manifest.json` and all `Packages/com.veyrmarch.*` source (the toolkit contains rewritten, generalised code, not these files).
- `Packages/com.veyrmarch.content/**`: game content and tuning (items, recipes, bosses, regions, names).
- `web/**`: the game client, server schema (`schema.sql`, `seed.sql`, `gen-seed.mjs`), realm dev server, fixtures, e2e captures, `web/.env*`, `vercel.json`, `web/vercel.json`.
- `web/public/**`: models, music, art; in particular `web/public/art/*.webp` and icons whose rights are unconfirmed (D26), and `web/public/audio/music/*` (ElevenLabs licence is personal to the owner's plan).
- `Docs/**`: design bibles, art direction, programme and backlog, ops prompts, audio rights statement and receipts, graphics evidence screenshots and VQ baselines.
- `DEVELOPMENT_LOG.md`, `PROJECT_AUDIT.md`, `KNOWN_ISSUES.md`, `TECHNICAL_DEBT.md`, `PHONE_TEST.md`, `CHANGELOG.md` (game), `THIRD_PARTY_NOTICES.md` (game).
- `tools/unity-api-stubs/**`, `sim/**` (game harness).
- `.github/workflows/ci.yml` (game CI) and any deployment configuration.
- Any `.env`, key, keystore or credential file, should one ever appear.
- Anything relating to PeakSwift (none was found in this repository; PeakSwift was not accessed).

The Tickwright repository was created as a fresh repository from the toolkit files alone, not as a fork, so no game history travels with it. Its first commit was scanned for credentials, assets and personal data before pushing; CI repeats the check on every change.

## 7. Test coverage

| Codebase | Tests | Coverage |
| --- | --- | --- |
| Veyrmarch C# (existing) | 134 passing | Not measured by the project |
| Tickwright (new) | 117 passing (41 Core, 39 Authority, 21 Networking, 8 Diagnostics, 8 Integration) | 98.3% lines, 96.3% branches (coverlet + ReportGenerator, Release build) |

## 8. Recommended product structure

Implemented as four packages sharing one version (details and rationale in [`docs/architecture.md`](https://github.com/charliebrock2004/tickwright/blob/main/docs/architecture.md)):

- `Tickwright.Core`: no dependencies; useful on its own for any fixed-step game.
- `Tickwright.Authority`: server-side rules hosting and validation.
- `Tickwright.Networking`: transport-independent client/server contract and test network.
- `Tickwright.Diagnostics`: timings and replay verification.

Rejected alternatives: one monolithic package (forces networking on single-player users); a package per type (needless version juggling); shipping the Veyrmarch packages renamed (they contain game rules and content).

**Name.** "Veyrmarch Simulation Toolkit" ties the library to a game other developers do not know and makes it read as a game mod. *Tickwright* is neutral and descriptive, and the package ids `Tickwright`, `Tickwright.Core` were free on NuGet when checked on 2026-12-04 (HTTP 404 from the NuGet flat container). GitHub organisation/repository name availability and trademark conflicts were **not** checked.

## 9. Roadmap

1. **Owner approvals** (`TICKWRIGHT_RELEASE_READINESS.md`): licence, name and repository done; making it public and the first package release need the owner's hands (see that file).
2. **Public 0.1 preview** and the [90-day plan](https://github.com/charliebrock2004/tickwright/blob/main/docs/community/90-day-plan.md).
3. **Unity verification**, benchmarks, recording serialisation (toolkit `ROADMAP.md`).
4. **Optional: Veyrmarch adopts Tickwright.** Replace `Movement.ValidateClaim`, `EmbeddedHost`'s stepping, `HurtboxHistory` and `Reconciler` with toolkit calls, keeping the 134 game tests green. This makes Veyrmarch the first real user (honest evidence of use) and removes duplicate code. Not done in this branch, by instruction: the game was to be preserved untouched.
5. **Game security follow-ups** from section 4.2 (rate limiting, private Realtime channels, purge job, `npm audit fix` for dev dependencies, a gitleaks run in CI).
