# Progress

Last updated: 2026-12-04

## Current state

- Backend (Fastify 5): written for Demo Mode. `/health`, `GET /api/worlds`, `GET /api/worlds/:id`, `POST /api/worlds` (503 until an LLM adapter exists). Three demo worlds.
- Frontend (SvelteKit 3.5, Tailwind 4.3): written. Landing page `/`, world route `/worlds/[id]`, error page, Vite `/api` proxy. Modern editorial palette and fonts (ADR-008).
- Not verified: Node.js could not be run from the shell during this session (sandbox). No `npm install`, build, server start, or browser check has happened for the new code. No automated tests were written, per the user's instruction.
- The first-screen prototype was not saved as a file. The landing page itself is the implementation.
- Empty `.gitkeep` files remain in `backend/src/domain`, `application`, `ports`, and `frontend/src/lib/*`. Their removal needs approval.
- `bulletin-board-system/` holds untracked source lists. It is read-only.
- Stack (ADR-004, ADR-006, ADR-007): SvelteKit + Tailwind in `frontend/`, Fastify in `backend/`, JavaScript with JSDoc, npm workspaces, Node.js 22.17 or newer.

## Next step (user)

1. `npm install` from the repo root (if not done since the frontend changes).
2. Terminal 1: `npm run dev -w backend`
3. Terminal 2: `npm run dev -w frontend`, then open the printed URL.
4. Check the demo flow in the list below. Report any failure with the step number.

## Manual demo checklist

1. Landing page loads, the hero shows the Kyoto preview, and "Explore demo worlds" scrolls to three cards.
2. Each card opens `/worlds/<id>` with boards, users, the door game, and the sysop line.
3. `/worlds/missing` shows the error page with "That world does not exist".
4. Submitting the intent form shows "World generation is not configured yet" (503).
5. Stop the backend, reload the landing page, and check the network error message.
6. Keyboard: Tab reaches the skip link, nav, buttons, and form. Focus is visible.
7. Narrow window (about 390 px): the hero, cards, and world columns stack without overflow.
8. Contrast: check ink on paper, muted on paper, and white on accent with a checker.

## Open items

- LLM provider and hosting: TBD. The generator port is still unconfigured.
- Copy: the headline, lede, and "How it works" text are first drafts that need the copy owner's approval.
- Fonts load from Google Fonts. Self-host before release.
- Production build target: `adapter-auto` is still the default. Production API routing is not set up.
- Hackathon rules document and deadline: not provided.
