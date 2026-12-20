# Progress

Last updated: 2026-12-18

## Current state

- Live telnet directory (ADR-010 to ADR-013, ADR-015):
  - `/` lists all 1,074 systems from the Telnet BBS Guide, November 2026 edition.
  - Guided routes, search, software, country, new, and reachability filters use shareable URLs.
  - Results sort by directory order, name, update date, or status and use numbered paging.
  - Browser-local favorites and successful-connection history form a personal dial list.
  - `/bbs/[id]` shows details and connection guidance. `/bbs/[id]/connect` opens xterm.js.
  - Terminal initialization has retry, screen-reader mode, mobile keys, CP437/UTF-8, and Backspace options.
  - The secure WebSocket bridge connects only to listed hosts on public IPs. The client sends only a BBS id.
  - A background TCP check marks each BBS online or offline every 45 minutes.
- Visual direction is recorded in `DESIGN.md`: hybrid archive-terminal with the approved blue palette.
- AI demo worlds remain at `/demo`; the default generator is an offline template, not an LLM.
- Backend hardening and the read-only BBS importer remain unchanged.

## Verified

- `npm test`: setup/importer checks, 68 backend tests, and 47 frontend tests pass.
- `svelte-check`: 0 errors and 0 warnings. Production frontend build succeeds.
- Palette contrast: navy/paper 11.71:1, blue/paper 6.90:1, navy/cyan 5.92:1,
  muted/paper 7.13:1, and white/blue 7.14:1.
- Headless Chrome desktop and 390 px checks: no page overflow, mobile menu opens and closes with Escape,
  focus returns to Menu, sorting and discovery URLs work, favorites persist, and detail guidance renders.
- Live dial through the isolated test stack reached 20 For Beers BBS. Mobile terminal keys enabled,
  successful connection history persisted, and no console problems remained on the final run.
- Manual architecture checks in `AGENTS.md` are clean.

## Not verified

- Safari and Firefox browser behavior.
- A real touch device with its software keyboard open.
- A full new-user registration flow on a remote BBS.
- Production hosting and a production persistence adapter.

## Known issues

- `frontend/pnpm-lock.yaml` and `backend/pnpm-lock.yaml` are stale. Deleting them needs approval.
- `jsconfig.json` lists `vite.config.ts`. Fixing it needs `@types/node` (ADR-010).
- Vite refuses a second dev server without `--bypass-lock`.
- Port 3000 and 5173 may be held by the user's dev processes and can serve old code until restarted.
- Current BBS reachability status is process-local and starts unchecked after a backend restart.

## Next steps

- Run a manual Safari, Firefox, and physical-phone acceptance pass.
- Decide hosting for the long-running backend, WebSockets, and future telnet listener.
- Live user-created BBSes remain planned in `memory/plans/live-user-bbs.md`; Task 0 is the hosting/Postgres gate.
- SSH remains the next live-directory protocol phase behind `TerminalConnector`.
- Refresh the committed directory when a new approved source edition is imported.

## Open items

- LLM provider: TBD. The template generator remains the default.
- Self-host Fraunces and Inter before release.
- Empty `.gitkeep` files remain. Removal needs approval.
