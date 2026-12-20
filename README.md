<p align="center">
  <img src="./docs/case-study/assets/bbs-header.jpeg" alt="BBS/∞ - AI-powered Bulletin Board System" width="800" style="border-radius: 8px;">
</p>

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

Open the site. The home page is a directory of every system in the Telnet BBS
Guide. Use the guided routes, search, status filters, and sorting to find a
board. Save favorites in your personal dial list, then press Connect to dial in
from your browser with the board's real ANSI login screen in an 80×25 terminal.
No client is required.

Favorites and successful connection history stay in the current browser. The
app stores only the system ID, display name, and activity timestamps. It does
not store terminal input, credentials, or terminal output. Private-browsing
sessions and browsers that block local storage may not retain the dial list.

On a terminal page, press `Ctrl+]` to move keyboard focus out of xterm. Phone
layouts include Escape, Tab, Enter, Backspace, and arrow controls. CP437 is the
default character set for DOS-era boards; UTF-8 remains available for boards
that require it.

The AI worlds are on the Demo page. No install or login is needed. Demo Mode
has three prebuilt worlds. New worlds currently use an offline template
generator, not a configured LLM provider.

## Run it locally

```
npm install
npm run dev -w backend    # http://127.0.0.1:3000
npm run dev -w frontend   # http://localhost:5173
npm test
```

## Stack

Frontend: SvelteKit with Tailwind CSS v4, and xterm.js for the terminal. Backend:
Fastify 5 on Node.js 22.17 or newer. The backend bridges browser WebSockets to
telnet. It only connects to listed systems on public addresses. A generator
port isolates future LLM providers; the current default is an offline template.
Local code handles rendering, command parsing, and game rules. The code follows
clean architecture and separation of concerns.

## Credits

- BBS listings: [The BBS Corner Telnet BBS Guide](https://www.telnetbbsguide.com/), November 2026
  edition, a free list. Source files are in `bulletin-board-system/`.
- Terminal font: PxPlus IBM VGA 8x16 from [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/)
  by VileR, CC BY-SA 4.0.

## Agent setup

AI coding agents should read [AGENTS.md](AGENTS.md) first. It holds the
setup commands, code style, memory protocol, and safety rules. Run `npm test` to check the setup.
