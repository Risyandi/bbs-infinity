/**
 * Reads and validates settings from environment variables. Fails fast with
 * one error that lists every problem, so a bad deploy stops at boot.
 */

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];
const WORLD_GENERATORS = ['template', 'unconfigured'];
const DEFAULT_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173';

/**
 * @typedef {Object} TerminalConfig
 * @property {number} maxSessionsPerIp
 * @property {number} maxSessionsTotal
 * @property {number} connectsPerMinute
 * @property {number} connectTimeoutMs
 * @property {number} idleTimeoutMs
 * @property {number} maxSessionMs
 *
 * @typedef {Object} StatusConfig
 * @property {boolean} enabled
 * @property {number} intervalMs
 * @property {number} concurrency
 * @property {number} timeoutMs
 *
 * @typedef {Object} Config
 * @property {number} port
 * @property {string} host
 * @property {string} logLevel
 * @property {boolean} trustProxy
 * @property {string[]} allowedOrigins Origins allowed to open terminal WebSockets.
 * @property {'template' | 'unconfigured'} worldGenerator
 * @property {number} rateLimitPerMinute HTTP requests per minute per client IP.
 * @property {TerminalConfig} terminal
 * @property {StatusConfig} status
 */

export class ConfigError extends Error {
  /** @param {string[]} problems */
  constructor(problems) {
    super(`Invalid configuration:\n- ${problems.join('\n- ')}`);
    this.name = 'ConfigError';
    this.problems = problems;
  }
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {Readonly<Config>}
 */
export function loadConfig(env = process.env) {
  /** @type {string[]} */
  const problems = [];
  const read = createReader(env, problems);

  const config = {
    port: read.integer('PORT', 3000, 0, 65535),
    host: read.text('HOST', '127.0.0.1'),
    logLevel: read.oneOf('LOG_LEVEL', 'info', LOG_LEVELS),
    trustProxy: read.boolean('TRUST_PROXY', false),
    allowedOrigins: read.origins('ALLOWED_ORIGINS', DEFAULT_ORIGINS),
    worldGenerator: /** @type {Config['worldGenerator']} */ (
      read.oneOf('WORLD_GENERATOR', 'template', WORLD_GENERATORS)
    ),
    rateLimitPerMinute: read.integer('RATE_LIMIT_PER_MINUTE', 120, 1, 100_000),
    terminal: {
      maxSessionsPerIp: read.integer('TERMINAL_MAX_SESSIONS_PER_IP', 3, 1, 100),
      maxSessionsTotal: read.integer('TERMINAL_MAX_SESSIONS_TOTAL', 100, 1, 10_000),
      connectsPerMinute: read.integer('TERMINAL_CONNECTS_PER_MINUTE', 10, 1, 1000),
      connectTimeoutMs: read.integer('TERMINAL_CONNECT_TIMEOUT_MS', 15_000, 1000, 120_000),
      idleTimeoutMs: read.integer('TERMINAL_IDLE_TIMEOUT_MS', 15 * 60_000, 10_000, 24 * 3_600_000),
      maxSessionMs: read.integer('TERMINAL_MAX_SESSION_MS', 2 * 3_600_000, 60_000, 24 * 3_600_000),
    },
    status: {
      enabled: read.boolean('STATUS_CHECK_ENABLED', true),
      intervalMs: read.integer('STATUS_CHECK_INTERVAL_MS', 45 * 60_000, 60_000, 24 * 3_600_000),
      concurrency: read.integer('STATUS_CHECK_CONCURRENCY', 20, 1, 200),
      timeoutMs: read.integer('STATUS_CHECK_TIMEOUT_MS', 5000, 500, 60_000),
    },
  };

  if (problems.length > 0) {
    throw new ConfigError(problems);
  }
  return deepFreeze(config);
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {string[]} problems
 */
function createReader(env, problems) {
  /** @param {string} name */
  const raw = (name) => {
    const value = env[name];
    return value === undefined || value.trim() === '' ? undefined : value.trim();
  };

  return {
    /** @param {string} name @param {string} fallback */
    text(name, fallback) {
      return raw(name) ?? fallback;
    },
    /** @param {string} name @param {number} fallback @param {number} min @param {number} max */
    integer(name, fallback, min, max) {
      const value = raw(name);
      if (value === undefined) return fallback;
      const number = Number(value);
      if (!/^\d+$/.test(value) || number < min || number > max) {
        problems.push(`${name} must be a whole number from ${min} to ${max}.`);
        return fallback;
      }
      return number;
    },
    /** @param {string} name @param {boolean} fallback */
    boolean(name, fallback) {
      const value = raw(name)?.toLowerCase();
      if (value === undefined) return fallback;
      if (value === 'true' || value === '1') return true;
      if (value === 'false' || value === '0') return false;
      problems.push(`${name} must be "true" or "false".`);
      return fallback;
    },
    /** @param {string} name @param {string} fallback @param {string[]} choices */
    oneOf(name, fallback, choices) {
      const value = raw(name) ?? fallback;
      if (!choices.includes(value)) {
        problems.push(`${name} must be one of: ${choices.join(', ')}.`);
        return fallback;
      }
      return value;
    },
    /** @param {string} name @param {string} fallback */
    origins(name, fallback) {
      const list = (raw(name) ?? fallback).split(',').map((item) => item.trim()).filter(Boolean);
      const invalid = list.filter((origin) => !isOrigin(origin));
      if (invalid.length > 0) {
        problems.push(`${name} must be a comma-separated list of origins such as https://example.com.`);
      }
      return list;
    },
  };
}

/** @param {string} value */
function isOrigin(value) {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === value;
  } catch {
    return false;
  }
}

/**
 * @template T
 * @param {T} value
 * @returns {Readonly<T>}
 */
function deepFreeze(value) {
  for (const child of Object.values(/** @type {object} */ (value))) {
    if (child && typeof child === 'object') deepFreeze(child);
  }
  return Object.freeze(value);
}
