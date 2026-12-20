import { BBS_SORTS, BBS_STATUSES, PAGE_SIZE_MAX, QUERY_MAX_LENGTH } from '../../application/list-bbs.js';
import { BBS_ID_PATTERN, BBS_LIMITS } from '../../domain/bbs.js';

/** Route params for /api/bbs/:id and /api/bbs/:id/terminal. */
export const bbsIdParams = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', maxLength: BBS_LIMITS.id, pattern: BBS_ID_PATTERN.source },
  },
};

/** Query string for GET /api/bbs. */
export const bbsListQuery = {
  type: 'object',
  additionalProperties: false,
  properties: {
    q: { type: 'string', maxLength: QUERY_MAX_LENGTH },
    software: { type: 'string', maxLength: BBS_LIMITS.software },
    country: { type: 'string', maxLength: BBS_LIMITS.location },
    isNew: { type: 'boolean' },
    status: { type: 'string', enum: [...BBS_STATUSES] },
    sort: { type: 'string', enum: [...BBS_SORTS] },
    page: { type: 'integer', minimum: 1, maximum: 10_000 },
    pageSize: { type: 'integer', minimum: 1, maximum: PAGE_SIZE_MAX },
  },
};

const endpoint = {
  type: 'object',
  required: ['host', 'port'],
  properties: {
    host: { type: 'string' },
    port: { type: 'integer' },
  },
};

const status = {
  type: 'object',
  required: ['state', 'checkedAt'],
  properties: {
    state: { type: 'string' },
    checkedAt: { type: ['string', 'null'] },
  },
};

const summaryProperties = {
  id: { type: 'string' },
  name: { type: 'string' },
  isNew: { type: 'boolean' },
  lastUpdated: { type: ['string', 'null'] },
  location: { type: 'string' },
  software: { type: 'string' },
  telnet: endpoint,
  status,
};

/** Response schema for GET /api/bbs. Fastify drops fields not listed here. */
export const bbsPage = {
  type: 'object',
  required: ['items', 'total', 'page', 'pageSize'],
  properties: {
    items: {
      type: 'array',
      items: { type: 'object', required: Object.keys(summaryProperties), properties: summaryProperties },
    },
    total: { type: 'integer' },
    page: { type: 'integer' },
    pageSize: { type: 'integer' },
  },
};

/** Response schema for GET /api/bbs/:id. */
export const bbsDetail = {
  type: 'object',
  required: [...Object.keys(summaryProperties), 'nodes', 'login', 'web', 'description'],
  properties: {
    ...summaryProperties,
    nodes: { type: 'string' },
    login: { type: 'string' },
    web: { type: 'string' },
    description: { type: 'string' },
  },
};

const facetList = {
  type: 'array',
  items: {
    type: 'object',
    required: ['value', 'count'],
    properties: { value: { type: 'string' }, count: { type: 'integer' } },
  },
};

/** Response schema for GET /api/bbs/facets. */
export const bbsFacets = {
  type: 'object',
  required: ['total', 'source', 'software', 'countries'],
  properties: {
    total: { type: 'integer' },
    source: {
      type: 'object',
      required: ['files', 'edition', 'publisher', 'url'],
      properties: {
        files: { type: 'array', items: { type: 'string' } },
        edition: { type: 'string' },
        publisher: { type: 'string' },
        url: { type: 'string' },
      },
    },
    software: facetList,
    countries: facetList,
  },
};
