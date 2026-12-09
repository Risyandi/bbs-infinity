---
inclusion: always
---

# Product

BBS/∞ is a browser-native, AI-powered Bulletin Board System. A user types an
intent, such as a trip plan, a topic, or a URL. The app builds a playable BBS
from it: message boards, in-character users, an AI sysop the user can question,
downloadable files, and a generated ASCII door game.

Key idea: the LLM returns structured JSON state. A deterministic local renderer
turns that state into the interface. Changing a constraint updates the boards,
game parameters, and sysop replies.

Demo Mode ships three prebuilt worlds so visitors can explore with no install and no login.

Full agent rules: see `AGENTS.md`.
