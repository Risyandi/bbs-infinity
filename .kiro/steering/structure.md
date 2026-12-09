---
inclusion: always
---

# Structure

Current layout. `frontend/` and `backend/` exist from the scaffold (Task 7).
Empty layer folders hold `.gitkeep` until real code lands.

```
bbs-infinity/
├── AGENTS.md                 agent rules (source of truth)
├── CLAUDE.md                 Claude Code adapter (imports AGENTS.md)
├── README.md                 public overview
├── .kiro/steering/           Kiro context (this folder)
├── memory/                   git-tracked project memory
├── scripts/                  setup checks (npm test)
├── bulletin-board-system/    read-only BBS list source files
├── frontend/                 SvelteKit + Tailwind CSS (UI only)
│   └── src/
│       ├── lib/domain/       pure rendering and game rules (no Svelte, no fetch)
│       ├── lib/api/          typed client for the backend (adapter)
│       ├── lib/components/   presentational components
│       └── routes/           thin: load data, compose components
├── backend/                  Fastify 5 (HTTP and use cases)
│   └── src/
│       ├── domain/           world model and rules (pure, no framework imports)
│       ├── application/      use cases: createWorld, askSysop, getBoards
│       ├── ports/            interfaces for the LLM provider and storage
│       ├── adapters/         http/ (routes and JSON schemas), llm/, storage/
│       └── server.js         composition root: wires adapters to use cases
└── package.json              scripts and workspaces (added in scaffold phase)
```

Rules:
- Dependencies point inward: adapters to application to domain. Domain imports nothing outward.
- Names: lowercase with hyphens for files and folders. Use `.mjs` for Node scripts.
- Do not rename or edit files in `bulletin-board-system/`.

Full agent rules: see `AGENTS.md`.
