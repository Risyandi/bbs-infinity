# bbs-infinity

> Type anything from today; get a playable online world from 1996.

BBS/∞ is a browser-native, AI-powered Bulletin Board System. Enter a modern
intent, such as a trip plan, a topic, or a URL. The app compiles it into a
coherent, explorable BBS. You get message boards, in-character users, a sysop
you can question, downloadable files, and a generated ASCII door game.

## Why it's different

Most "retro AI" demos are a chatbox with a green theme. Here the LLM returns
structured state (JSON), and a deterministic renderer turns it into a
persistent, interactive world. Change a constraint, and the boards, game
parameters, and sysop replies update to match.

## Try it

Open the demo link. No install, no login. Demo Mode has three prebuilt
worlds, so you can explore instantly.

## Stack

Frontend: SvelteKit with Tailwind CSS v4. Backend: Fastify 5 on Node.js 22.17 or
newer. The LLM generates content and state. Local code handles rendering,
command parsing, and game rules. The code follows clean architecture and
separation of concerns.

## Agent setup

AI coding agents should read [AGENTS.md](AGENTS.md) first. It holds the
setup commands, code style, memory protocol, and safety rules. Run `npm test` to check the setup.
