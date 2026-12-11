# Glossary

- **BBS**: Bulletin Board System. A dial-up or telnet community server with
  message boards, files, and games. Predates the web.
- **BBS/∞**: This project. A browser-based BBS generated from a user's intent.
- **Sysop**: System operator. The person who runs a BBS. In this app, an
  in-character AI sysop answers user questions.
- **Door game**: A small game run from a BBS menu. In this app, an ASCII game
  generated from the world's parameters.
- **Telnet BBS guide**: The list published by telnetbbsguide.com. Used as
  source material in `bulletin-board-system/`.
- **Directory**: The 1,074 listed systems, imported into `backend/src/data/bbs-directory.json`.
- **Telnet bridge**: The backend WebSocket route that relays bytes between the browser terminal and a BBS.
- **CP437**: The DOS character set most BBSes send. It holds the box-drawing and shading characters.
- **Structured state**: The JSON the LLM returns. The local renderer turns it
  into the BBS screens.
- **Steering**: Kiro's persistent project context files in `.kiro/steering/`.
- **AGENTS.md**: Open format for instructions read by coding agents.
- **Clean architecture**: A layered design where business rules (domain) do not
  depend on frameworks, the database, or the network.
- **Domain**: The pure business rules and data types. No framework imports.
- **Application (use case)**: One user action, such as creating a world. It
  coordinates domain code and ports.
- **Port**: An interface the application needs, such as an LLM provider or storage.
- **Adapter**: An implementation of a port, or an entry point such as an HTTP route.
- **Composition root**: The one place that creates adapters and passes them to use cases (`backend/src/server.js`).
- **SvelteKit**: The frontend framework for the browser UI.
- **Fastify**: The Node.js HTTP framework for the backend.
- **Tailwind CSS v4**: The utility-first CSS framework, loaded through the Vite plugin.
