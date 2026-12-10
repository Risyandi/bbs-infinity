# Progress

Last updated: 2026-12-04

## Current state

- Backend (Fastify 5): written for Demo Mode. `/health`, `GET /api/worlds`, `GET /api/worlds/:id`, `POST /api/worlds` (503 until an LLM adapter exists). Three demo worlds.
- Frontend (SvelteKit 3.5, Tailwind 4.3): `#lib` alias fixed in all imports. `.env` with `BACKEND_URL` added. Landing page `/`, world route `/worlds/[id]`, error page, Vite `/api` proxy. Modern editorial palette and fonts (ADR-008).
- The Vite dev process for the frontend is already running. It should serve without the module_removed_lib error now.
- Empty `.gitkeep` files remain in `backend/src/domain`, `application`, `ports`, and `frontend/src/lib/*`. Their removal needs approval.
- `bulletin-board-system/` holds untracked source lists. It is read-only.
- Stack (ADR-004, ADR-006, ADR-007, ADR-008): SvelteKit + Tailwind in `frontend/`, Fastify in `backend/`, JavaScript with JSDoc, npm workspaces, Node.js 22.17 or newer.

## What was fixed

- SvelteKit 3 uses `#lib` instead of `$lib`. Changed `frontend/src/routes/+page.js`, `frontend/src/routes/worlds/[id]/+page.js`, `frontend/src/routes/+layout.svelte`, `frontend/src/lib/components/Hero.svelte`, `frontend/src/lib/components/WorldDetail.svelte`, and `frontend/src/lib/components/IntentForm.svelte`.
- Added `frontend/.env` with `BACKEND_URL=http://127.0.0.1:3000`.

## Next step (user)

1. Open `http://localhost:5173` (or the URL Vite printed).
2. Check the demo flow listed in the previous `progress.md` entry.
3. Report any error.

## Open items

- LLM provider and hosting: TBD. The generator port is still unconfigured.
- Copy: the headline, lede, and "How it works" text are first drafts that need the copy owner's approval.
- Fonts load from Google Fonts. Self-host before release.
- Production build target: `adapter-auto` is still the default. Production API routing is not set up.
- Hackathon rules document and deadline: not provided.
