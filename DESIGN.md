# BBS/∞ design direction

## Identity

BBS/∞ is a searchable archive of living bulletin board systems. The web interface should feel like a maintained dialing directory, while the connected terminal remains authentic to the remote BBS.

## Audience

The directory serves newcomers, casual web users, BBS enthusiasts, and hackathon judges. Plain-language discovery comes first. Technical address and terminal controls remain available without dominating the first screen.

## Visual language

- Hybrid archive-terminal: editorial reading surfaces around a real VGA terminal.
- Light directory theme for sustained reading. Dark styling is confined to the terminal.
- Flat surfaces, strong rules, compact ledger rows, and one clear action per decision.
- No decorative gradients, glass effects, background grids, glows, or fake terminal windows.

## Palette

- Deep navy `#1B365D`: headings, text, rules, and structural framing.
- Action blue `#005A9C`: links, primary actions, focus, and selected controls.
- Signal cyan `#60C1E5`: informational and active-state surfaces, paired with deep navy text.
- Paper `#FBFBFB`: primary background.
- Neutral panel and rule colors may be derived by mixing paper with deep navy.
- White text must not be placed on signal cyan.

## Typography

- Fraunces for editorial headings. It gives the directory the character of an archival publication.
- Inter for controls, descriptions, and dense directory information.
- IBM VGA only inside the live terminal and terminal addresses where fixed-width alignment helps.

## Layout and signature

The signature element is the dialing ledger: real directory rows organized around name, reachability, place, software, and the next action. Guided routes and a personal dial list support discovery without turning the page into a dashboard.

## Interaction

- Progressive enhancement for search, filtering, sorting, and pagination.
- Browser-local favorites and recent connections are optional enhancements and never block browsing.
- Controls use plain verbs and explain remote-system boundaries.
- Primary touch targets are at least 44 by 44 CSS pixels.

## Motion

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

Use motion only for functional state changes, menu transitions, and focus. Do not use ambient, looping, or decorative animation. Honor `prefers-reduced-motion`.
