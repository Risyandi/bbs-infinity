/**
 * Prebuilt worlds for Demo Mode. They are checked with parseWorld when the server starts.
 * @type {import('../domain/world.js').World[]}
 */
export const demoWorlds = [
  {
    id: 'kyoto-trip-plan',
    title: 'Kyoto Trip Plan',
    summary: 'A three-day Kyoto trip planned by travelers and a sysop who knows the temples.',
    boards: [
      {
        id: 'temple-routes',
        name: 'Temple Routes',
        description: 'Walking routes between shrines, with timing tips.',
      },
      {
        id: 'ramen-scouts',
        name: 'Ramen Scouts',
        description: 'Where to eat, and where the queues are shortest.',
      },
    ],
    users: [
      {
        id: 'zen-kat',
        handle: 'ZEN_KAT',
        persona: 'A slow-travel fan who books early and walks everywhere.',
      },
      {
        id: 'neon-ramen',
        handle: 'NEONRAMEN',
        persona: 'A night-owl foodie who maps every izakaya.',
      },
    ],
    game: {
      title: 'Shrine Quest',
      description: 'Visit five shrines in ASCII and collect stamps before the last bus.',
    },
    sysop: {
      name: 'SYSOP-KYO',
      greeting: 'Welcome to Kyoto BBS. Ask about routes, food, or the game.',
    },
  },
  {
    id: 'retro-computing-club',
    title: 'Retro Computing Club',
    summary: 'A 1996 board for people who still tune modems and trade DOS tips.',
    boards: [
      {
        id: 'modem-tuning',
        name: 'Modem Tuning',
        description: 'Init strings, line noise, and how to get 28.8 without drops.',
      },
      {
        id: 'dos-tips',
        name: 'DOS Tips',
        description: 'AUTOEXEC and CONFIG tricks for more free memory.',
      },
    ],
    users: [
      {
        id: 'sysop-mark',
        handle: 'SYSOPMARK',
        persona: 'The sysop who has run this board since 1993.',
      },
      {
        id: 'baudrate',
        handle: 'BAUDRATE',
        persona: 'A patient caller who asks the questions everyone else is afraid to ask.',
      },
    ],
    game: {
      title: 'Dial-Up Dungeon',
      description: 'A text dungeon where each level costs one minute of connect time.',
    },
    sysop: {
      name: 'MARK-SYS',
      greeting: 'Logged in at 14400. Ask about modems, DOS, or the dungeon.',
    },
  },
  {
    id: 'open-source-docs',
    title: 'Docs Corner',
    summary: 'A board about a project documentation, built from its public docs page.',
    boards: [
      {
        id: 'release-notes',
        name: 'Release Notes',
        description: 'What changed in each version and what broke.',
      },
      {
        id: 'questions',
        name: 'Questions and Answers',
        description: 'Setup questions that the docs should have answered.',
      },
    ],
    users: [
      {
        id: 'doc-hound',
        handle: 'DOCHOUND',
        persona: 'A reader who finds every missing step in the install guide.',
      },
      {
        id: 'newbie-nina',
        handle: 'NEWBIENINA',
        persona: 'A first-time contributor who asks simple, honest questions.',
      },
    ],
    game: {
      title: 'Bug Hunt',
      description: 'Find typos in the docs before the sysop does.',
    },
    sysop: {
      name: 'DOC-SYSOP',
      greeting: 'Welcome to the Docs Corner. Ask where the docs fall short.',
    },
  },
];
