# Plan: live user-created BBSes

Status: approved scope, not started. Decisions are in `decisions.md` (ADR-014).
Last updated: 2026-12-13.

## Goal

User-created BBSes (today: generated from an intent, held in memory) become live,
persistent BBSes. Anyone can create one and post with a handle, with no login.
Visitors connect from a browser terminal or a telnet client, read and post to
shared boards, and see who is online.

## Agreed scope

| Question | Answer | Meaning |
| --- | --- | --- |
| Scope | 1c | Browser terminal for everyone, plus a telnet listener. Both use one session engine. |
| Telnet server | 1a | Minimal server on `node:net`. Extend `telnet-codec.js` with server-side negotiation. |
| Persistence | 2b | Postgres from day one. Needs a hosted Postgres and a hosting decision. |
| Access | 3a | Anonymous visitors pick a handle. Needs rate limits and content controls. |
| Telnet routing | shared port | One telnet port. The caller picks a BBS from a menu. |

## Constraints

- Hosting is TBD (`progress.md`). The telnet listener and the WebSocket need a
  long-running Node process with open TCP ports. Serverless hosts do not fit.
- Postgres needs a hosted instance. Local development uses a Postgres container.
  Task 0 must settle this before Task 2 runs in production.
- Architecture (`AGENTS.md`): domain imports nothing outward. `server.js` is the
  only composition root. JavaScript with JSDoc, no TypeScript source.
- Any new package needs an ADR-005 entry in `decisions.md` (for example `pg`).
- Telnet and user text are untrusted. Strip control characters before display.
  Never take a host or port from the client.

## Design

One pure session engine in the domain layer decides what a caller sees and what
changes. Two adapters drive it: the WebSocket route (browsers) and the `node:net`
telnet listener. Postgres stores BBSes, boards, and posts. An in-process event
port pushes new posts to open sessions.

```
Browser (xterm.js) --WebSocket--> ws adapter ----\
                                                  >--> session use case --> BBS engine (pure)
Telnet client -----TCP :2323----> telnet adapter -/          |
                                                             +--> BBS repository port --> Postgres adapter
                                                             +--> event port (in-process)
```

Known limit: the in-process event port works for one backend process only.
Scaling out needs Postgres LISTEN/NOTIFY or another broker (a later ADR).

## Open decisions

1. Hosting provider. Gates Task 0 and Task 9.
2. Moderation: may the BBS creator delete or hide posts? Scope 3a says anonymous,
   so this is not yet settled.
3. Retention: how long an inactive BBS is kept.
4. Mapping: whether a user-created BBS keeps the AI world (sysop text, generated
   boards) or starts from an empty template.

## Tasks

Each task ends with something runnable or testable. Run `npm test` before closing a task.

### Task 0: Hosting and Postgres decision gate (no code)
- Pick a host with a long-lived Node process, an open telnet port, and managed Postgres.
- Compare at least two hosts on port access, process model, Postgres cost, and backups.
- Record the choice as an ADR. Approve the `pg` package in the same entry (ADR-005).
- Demo: the ADR exists.

### Task 1: BBS domain model and rules
- Files: `backend/src/domain/bbs-live/` (BBS, board, post, handle, caller).
- Rules: handle length and charset, post length limit, strip ESC and other control characters from all user text.
- Tests: `node:test`, including ANSI-injection cases.
- Demo: `npm test` passes the new suites.

### Task 2: Persistence port with in-memory and Postgres adapters
- Files: `ports/bbs-repository.js`, `adapters/persistence/in-memory-bbs-repository.js`,
  `adapters/persistence/postgres-bbs-repository.js`, `migrations/001-init.sql`.
- Parameterized queries only. `DATABASE_URL` validated in `config.js`.
- Tests: one contract suite run against both adapters. The Postgres suite runs only
  when `DATABASE_URL` is set, so `npm test` passes without a database.
- Demo: create a BBS, restart the backend, and it is still listed.

### Task 3: Create-BBS use case replaces the in-memory world store for user BBSes
- `POST /api/worlds` saves the BBS and its boards through the repository.
- `/demo` keeps the existing demo data.
- Generator output is validated at the schema boundary, as today.
- Demo: the intent form creates a BBS that survives a restart.

### Task 4: Pure BBS session engine
- File: `backend/src/domain/bbs-live/engine.js`. Input: one line and session state.
  Output: 80x25 ANSI text and the next state. No I/O.
- Screens: handle prompt, main menu, board list, read, post, who's online, log off.
- Tests: scripted sessions that check screens and state transitions.
- Demo: a dev script pipes lines into the engine and prints the screens.

### Task 5: Web terminal for user BBSes
- Route: `adapters/ws/bbs-live-route.js`, modeled on `terminal-route.js` (origin check,
  close codes, backpressure).
- Frontend: `/bbs/user/[id]/connect`, reusing the xterm wrapper. Calls only `src/lib/api`.
- Demo: post in the browser, refresh, and the post stays.

### Task 6: Live presence and real-time updates
- Port `ports/bbs-events.js` with an in-memory adapter. The use case forwards events to open sessions.
- Cap concurrent callers per BBS.
- Demo: two tabs. A post in one appears in the other.

### Task 7: Telnet listener on a shared port
- File: `adapters/telnet/telnet-server.js` on `node:net`.
- Codec: add server mode. Send `IAC WILL/DO` for BINARY, SGA, ECHO. Read NAWS for size.
- Config: port (default 2323), idle timeout, max connections, input line-length cap.
- Tests: loopback test with a real `net` client that negotiates and plays a short session.
- Demo: `telnet localhost 2323`, pick a BBS, post, and see it in the browser.

### Task 8: Abuse controls
- Per-IP limits for connections and posts, cooldown between posts, per-handle post limit,
  hide flag on posts (moderation depends on open decision 2).
- HTTP uses `@fastify/rate-limit`. Telnet uses in-process limits.
- Demo: a scripted flood is rate-limited and the BBS stays responsive.

### Task 9: Deploy and operate
- Config only. Run backend and frontend on the chosen host with Postgres and the telnet port open.
- `/ready` checks the database. Daily Postgres backups. Document the ports to open.
- Demo: a public URL and a telnet address that a stranger can use.

### Task 10: Documentation and memory
- Update `README.md`, `AGENTS.md` (phase and commands), `progress.md`, and ADRs.
- Demo: a new developer can start the stack and reach a user BBS from the README alone.

## Verification

- `npm test` passes after each task.
- Manual architecture checks in `AGENTS.md` still print nothing.
- Final report lists changed files and anything not verified (for example, a real
  browser check and a real telnet client check).
