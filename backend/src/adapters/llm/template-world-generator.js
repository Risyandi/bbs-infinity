import { randomBytes } from 'node:crypto';

const TOPIC_MAX_LENGTH = 60;
const SLUG_MAX_LENGTH = 40;

/**
 * Offline world generator. It builds a world of fixed shape from the intent text,
 * without an LLM. Use it for Demo Mode and local development. It is not an LLM.
 * @returns {import('../../ports/world-generator.js').WorldGenerator}
 */
export function createTemplateWorldGenerator() {
  return {
    async generate(intent) {
      return buildTemplateWorld(intent, randomBytes(3).toString('hex'));
    },
  };
}

/**
 * Builds raw world data from an intent. The result is untrusted until parseWorld checks it.
 * @param {string} intent Non-empty, trimmed text.
 * @param {string} suffix Lowercase hex, makes the world id unique.
 * @returns {Record<string, unknown>}
 */
export function buildTemplateWorld(intent, suffix) {
  const topic = clip(intent.replace(/\s+/g, ' ').trim(), TOPIC_MAX_LENGTH);
  const title = capitalize(topic);
  const slug = slugify(topic) || 'world';

  return {
    id: `${slug}-${suffix}`,
    title,
    summary: clip(`A BBS built from the intent: ${intent.trim()}`, 500),
    boards: [
      { id: 'general', name: 'General', description: clip(`Talk about ${topic}.`, 300) },
      { id: 'files', name: 'Files', description: 'Notes and downloads for this world.' },
    ],
    users: [
      { id: 'operator', handle: 'OPERATOR', persona: 'Runs this board and knows the topic.' },
      { id: 'first-caller', handle: 'FIRSTCALL', persona: 'A visitor who asks the questions everyone has.' },
    ],
    game: { title: 'Door Quest', description: clip(`A text adventure about ${topic}.`, 300) },
    sysop: {
      name: 'SYSOP',
      greeting: clip(`Welcome to ${title}. Ask me anything about ${topic}.`, 300),
    },
  };
}

/**
 * @param {string} text
 * @returns {string} Lowercase words joined by single hyphens, without leading or trailing hyphens.
 */
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/^-+|-+$/g, '');
}

/**
 * @param {string} text
 * @param {number} max
 * @returns {string}
 */
function clip(text, max) {
  return text.length <= max ? text : `${text.slice(0, max - 3)}...`;
}

/**
 * @param {string} text
 * @returns {string}
 */
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
