# Progress

Last updated: 2026-12-13

## Current state

- Live telnet directory (ADR-010 to ADR-013):
  - `/` lists all 1,074 systems from the Telnet BBS Guide (November 2026), with search, software and
    country filters, "New this month", "Online only", and paging. Filters live in the URL.
  - `/bbs/[id]` shows listing details. `/bbs/[id]/connect` opens a live 80x25 xterm.js terminal.
  - The backend bridge `GET /api/bbs/:id/terminal` (WebSocket) connects only to listed hosts on public IPs.
  - A background TCP check marks each BBS online or offline every 45 minutes.
- AI demo worlds moved to `/demo` and `/demo/worlds/[id]`. `/worlds/[id]` redirects there (308).
- Backend hardening: validated env config, helmet, rate limit, body limit, timeouts, not-found handler,
  `/ready`, graceful shutdown. `buildServer()` now uses the template generator by default.
- `npm run import:bbs` rebuilds `backend/src/data/bbs-directory.json` from `bulletin-board-system/`.

## Verified

- `npm test`: setup and importer tests, 67 backend tests, 25 frontend tests, all passing.
- `svelte-check`: 0 errors, 0 warnings. `vite build`: succeeds.
- Manual architecture checks in `AGENTS.md`: clean.
- End to end through a separate Vite (5174) and backend (3100), so the user's 5173 and 3000 were untouched:
  pages return 200, an unknown BBS returns 404, `/worlds/:id` returns 308, the font is served.
  Live dials through the proxy reached 20 For Beers BBS (Mystic 1.12 banner) and A-Net Online
  (Synchronet 3.21 banner). A foreign Origin got close code 4003.

## Not verified

- A visual check in a real browser: ANSI art, font scaling, keyboard input, login as a new user.
- Diamond Mine Online (`sbbs.dmine.net:24`) closed without data in the test run. Cause not checked.
- Production hosting and a production adapter.

## Known issues

- `frontend/pnpm-lock.yaml` and `backend/pnpm-lock.yaml` are stale. Packages were installed with npm.
  Deleting them needs approval.
- `jsconfig.json` lists `vite.config.ts`. Fixing it needs `@types/node` (ADR-010).
- Vite refuses a second dev server for the project. Use `--bypass-lock` for a side instance.
- Port 3000 and 5173 are held by the user's dev processes. The running 3000 backend has the old code
  until it restarts.

## Next steps

- Live user-created BBSes: plan in `memory/plans/live-user-bbs.md` (ADR-014). Next is Task 0, the
  hosting and Postgres decision (no code). Then Task 1, the domain model.
- SSH phase: `ssh2` adapter behind the `TerminalConnector` port. SSH endpoints are already in the directory.
- Hosting: pick a host that runs a long-lived Node process with WebSockets. Switch from `adapter-auto`
  and serve frontend and backend on one origin, or set `ALLOWED_ORIGINS`.
- Monthly list refresh: add the new source file name to `scripts/import-bbs-list.mjs`, re-run the import.

## Open items

- LLM provider: TBD. The template generator is a stand-in.
- Demo copy is a first draft. Demo worlds are generic templates. Say so before a public demo.
- Fraunces and Inter load from Google Fonts. Self-host before release. The VGA font is self-hosted.
- Empty `.gitkeep` files remain. Removal needs approval.
