---
inclusion: always
---

# Technology

Approved stack (ADR-004 in `memory/decisions.md`):

- Frontend: SvelteKit with Tailwind CSS v4 (`@tailwindcss/vite`). Target browsers: Safari 16.4+, Chrome 111+, Firefox 128+.
- Backend: Fastify 5 on Node.js 22.17 or newer. Node 22 LTS is recommended.
- Architecture: clean architecture and separation of concerns.
- Rendering and command parsing: local, deterministic code in the frontend domain layer.
- LLM provider: TBD. Keep all LLM calls behind one backend port.
- Tests: `node:test` for the backend and setup checks. Vitest for the frontend.
- Hosting: TBD. The telnet bridge needs a long-running Node process with WebSockets, so serverless hosts do not fit.
- Terminal: `@xterm/xterm` 6 (the old `xterm` package is deprecated). Telnet bridge: `@fastify/websocket`.
- Language: JavaScript with JSDoc types (ADR-006). Do not add TypeScript source files.

Dependencies are allowed for the approved stack. Each new package needs a reason in `memory/decisions.md` (ADR-005).

Full agent rules: see `AGENTS.md`.
