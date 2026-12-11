# Progress

Last updated: 2026-12-04

## Current state

- Backend (Fastify 5): `/health`, `GET /api/worlds`, `GET /api/worlds/:id`, `POST /api/worlds`. Three demo worlds.
- World creation works by default through the offline template generator (`WORLD_GENERATOR=template`, ADR-009). It is not an LLM. `WORLD_GENERATOR=unconfigured` returns 503.
- Frontend (SvelteKit 3.5, Tailwind 4.3): landing `/`, world `/worlds/[id]`, error page, `/api` proxy to the backend. `BACKEND_URL` is read from `frontend/.env` through `loadEnv`.
- `pnpm run check`: 0 errors, 0 warnings.
- Verified through `http://localhost:5173`: list (200), world by id (200), world page (200), missing world (404), blank intent (400), created world fetched by id and shown in the list, and the world page for a created world (200).
- Not verified: a browser visual check, a production build, and automated tests (per the user's instruction).

## Known issues

- Fastify's own errors (for example, 414 for an overlong URL) return Fastify's default body. The frontend shows "Something went wrong" because it reads `error.code`. Low priority.
- Port 3000 is held by a `node` process started at 4:48 PM. It runs the current code, probably a `node --watch` backend from the user. Don't stop it without checking.

## Open items

- The project docs say npm. The user runs pnpm. Choose one and update `AGENTS.md`.
- LLM provider and hosting: TBD. The template generator is a stand-in.
- Copy: the headline, lede, and "How it works" text are first drafts that need the copy owner's approval.
- Demo worlds from the template are generic. Say so in the UI before a public demo.
- Fonts load from Google Fonts. Self-host before release.
- Production build target: `adapter-auto` is still the default.
- Empty `.gitkeep` files remain. Removal needs approval.
