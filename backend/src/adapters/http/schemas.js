import { INTENT_MAX_LENGTH } from '../../application/create-world.js';
import { ID_PATTERN, LIMITS } from '../../domain/world.js';

/** Route params for /api/worlds/:id. */
export const idParams = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', maxLength: LIMITS.id, pattern: ID_PATTERN.source },
  },
};

/** Body for POST /api/worlds. */
export const createWorldBody = {
  type: 'object',
  required: ['intent'],
  additionalProperties: false,
  properties: {
    intent: { type: 'string', minLength: 1, maxLength: INTENT_MAX_LENGTH, pattern: '\\S' },
  },
};

const worldSummary = {
  type: 'object',
  required: ['id', 'title', 'summary'],
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    summary: { type: 'string' },
  },
};

const board = {
  type: 'object',
  required: ['id', 'name', 'description'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
  },
};

const user = {
  type: 'object',
  required: ['id', 'handle', 'persona'],
  properties: {
    id: { type: 'string' },
    handle: { type: 'string' },
    persona: { type: 'string' },
  },
};

const game = {
  type: 'object',
  required: ['title', 'description'],
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
  },
};

const sysop = {
  type: 'object',
  required: ['name', 'greeting'],
  properties: {
    name: { type: 'string' },
    greeting: { type: 'string' },
  },
};

/** Response schema for GET /api/worlds. */
export const worldSummaryList = {
  type: 'array',
  items: worldSummary,
};

/** Response schema for a full world. Fastify drops fields not listed here. */
export const world = {
  type: 'object',
  required: ['id', 'title', 'summary', 'boards', 'users', 'game', 'sysop'],
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    summary: { type: 'string' },
    boards: { type: 'array', items: board },
    users: { type: 'array', items: user },
    game,
    sysop,
  },
};
