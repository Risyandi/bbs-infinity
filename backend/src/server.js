import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import websocket from '@fastify/websocket';
import Fastify from 'fastify';
import { createCheckBbsStatus } from './application/check-bbs-status.js';
import { createCreateWorld } from './application/create-world.js';
import { createGetBbsFacets } from './application/get-bbs-facets.js';
import { createGetBbs } from './application/get-bbs.js';
import { createGetWorld } from './application/get-world.js';
import { createListBbs } from './application/list-bbs.js';
import { createListWorlds } from './application/list-worlds.js';
import { createTerminalSessions } from './application/terminal-sessions.js';
import { registerBbsRoutes } from './adapters/http/bbs-routes.js';
import { handleHttpError, handleNotFound } from './adapters/http/error-handler.js';
import { registerHealthRoutes } from './adapters/http/health-route.js';
import { registerWorldRoutes } from './adapters/http/world-routes.js';
import { createTemplateWorldGenerator } from './adapters/llm/template-world-generator.js';
import { createUnconfiguredWorldGenerator } from './adapters/llm/unconfigured-world-generator.js';
import { createInMemoryWorldRepository } from './adapters/persistence/in-memory-world-repository.js';
import { createBbsDirectoryReader, loadBbsDirectoryFile } from './adapters/persistence/json-bbs-directory.js';
import { createMemoryStatusStore } from './adapters/persistence/memory-status-store.js';
import { createIntervalScheduler } from './adapters/status/interval-scheduler.js';
import { createTcpReachabilityProbe } from './adapters/status/tcp-reachability-probe.js';
import { createNetTelnetConnector } from './adapters/telnet/net-telnet-connector.js';
import { registerTerminalRoute } from './adapters/ws/terminal-route.js';
import { loadConfig } from './config.js';
import { demoWorlds } from './data/demo-worlds.js';
import { parseWorld } from './domain/world.js';

const BODY_LIMIT_BYTES = 16 * 1024;
const MAX_TERMINAL_FRAME_BYTES = 4 * 1024;
const SHUTDOWN_TIMEOUT_MS = 10_000;
const STATUS_FIRST_RUN_MAX_DELAY_MS = 30_000;

/**
 * @typedef {Object} ServerDeps Adapters a test can replace. Defaults are the production adapters.
 * @property {import('./ports/world-repository.js').WorldRepository} [worlds]
 * @property {import('./ports/world-generator.js').WorldGenerator} [generator]
 * @property {import('./domain/bbs.js').BbsDirectory} [bbsDirectory]
 * @property {import('./ports/terminal-connector.js').TerminalConnector} [connector]
 * @property {import('./ports/status-store.js').ReachabilityProbe} [probe]
 * @property {import('./ports/status-store.js').StatusStore} [statuses]
 */

/**
 * Builds the Fastify app. This is the composition root: adapters are created
 * here and injected into the use cases.
 * @param {{ config?: import('./config.js').Config, logger?: boolean | object } & ServerDeps} [options]
 * @returns {import('fastify').FastifyInstance}
 */
export function buildServer({ config = loadConfig({}), logger = false, ...deps } = {}) {
  const worlds = deps.worlds ?? createInMemoryWorldRepository(demoWorlds.map((w) => parseWorld(w)));
  const directory = createBbsDirectoryReader(deps.bbsDirectory ?? loadBbsDirectoryFile());
  const statuses = deps.statuses ?? createMemoryStatusStore();
  const sessions = createTerminalSessions({
    directory,
    connector: deps.connector ?? createNetTelnetConnector(),
    limits: config.terminal,
  });

  const app = Fastify({
    logger,
    trustProxy: config.trustProxy,
    bodyLimit: BODY_LIMIT_BYTES,
    connectionTimeout: 30_000,
    requestTimeout: 30_000,
    requestIdHeader: 'x-request-id',
    genReqId: () => randomUUID(),
  });
  app.setErrorHandler(handleHttpError);
  app.setNotFoundHandler(handleNotFound);

  let ready = true;
  app.addHook('preClose', async () => {
    ready = false;
  });

  app.register(helmet, {
    // The API serves JSON only, so nothing should load from it.
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  });
  app.register(rateLimit, { max: config.rateLimitPerMinute, timeWindow: '1 minute' });
  app.register(websocket, {
    options: { maxPayload: MAX_TERMINAL_FRAME_BYTES },
    errorHandler: (error, socket, request) => {
      request.log.warn({ err: error }, 'terminal socket error');
      socket.terminate();
    },
    preClose(done) {
      // Tell every browser why its session ended, then close remaining sockets.
      sessions.closeAll('SERVER_SHUTDOWN');
      for (const client of this.websocketServer.clients) client.close(1001, 'SERVER_SHUTDOWN');
      this.websocketServer.close();
      done();
    },
  });

  // Routes go in a child plugin so they load after the plugins above and get their hooks.
  app.register(async (api) => {
    registerHealthRoutes(api, { isReady: () => ready });
    registerWorldRoutes(api, {
      listWorlds: createListWorlds({ worlds }),
      getWorld: createGetWorld({ worlds }),
      createWorld: createCreateWorld({
        worlds,
        generator: deps.generator ?? generatorFromName(config.worldGenerator),
      }),
    });
    registerBbsRoutes(api, {
      listBbs: createListBbs({ directory, statuses }),
      getBbs: createGetBbs({ directory, statuses }),
      getBbsFacets: createGetBbsFacets({ directory }),
    });
    registerTerminalRoute(api, { sessions, allowedOrigins: config.allowedOrigins });
  });

  if (config.status.enabled) {
    const checkBbsStatus = createCheckBbsStatus({
      directory,
      statuses,
      probe: deps.probe ?? createTcpReachabilityProbe({ timeoutMs: config.status.timeoutMs }),
      concurrency: config.status.concurrency,
    });
    const scheduler = createIntervalScheduler({
      intervalMs: config.status.intervalMs,
      // Jitter, so restarts of several instances do not probe every BBS at the same moment.
      initialDelayMs: Math.floor(Math.random() * STATUS_FIRST_RUN_MAX_DELAY_MS),
      task: async (signal) => {
        const result = await checkBbsStatus({ signal });
        app.log.info(result, 'bbs status sweep finished');
      },
      onError: (err) => app.log.error({ err }, 'bbs status sweep failed'),
    });
    app.addHook('onReady', async () => scheduler.start());
    app.addHook('onClose', async () => scheduler.stop());
  }

  return app;
}

/**
 * Chooses the world generator from the WORLD_GENERATOR setting.
 * "template" (default) builds worlds offline. "unconfigured" turns creation off, so it returns 503.
 * @param {string | undefined} name
 * @returns {import('./ports/world-generator.js').WorldGenerator}
 */
export function generatorFromName(name) {
  const choice = name || 'template';
  if (choice === 'template') {
    return createTemplateWorldGenerator();
  }
  if (choice === 'unconfigured') {
    return createUnconfiguredWorldGenerator();
  }
  throw new Error(`Unknown WORLD_GENERATOR "${choice}". Use "template" or "unconfigured".`);
}

/**
 * Starts the server and closes it cleanly on SIGINT or SIGTERM.
 * @param {import('./config.js').Config} config
 */
async function start(config) {
  const app = buildServer({
    config,
    logger: {
      level: config.logLevel,
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    },
  });

  /** @param {string} signal */
  const shutdown = async (signal) => {
    app.log.info({ signal }, 'shutting down');
    setTimeout(() => {
      app.log.error('shutdown timed out, exiting');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS).unref();
    await app.close();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  try {
    await app.listen({ port: config.port, host: config.host });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

// Start the server only when this file is run directly, not when it is imported.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(/** @type {Error} */ (err).message);
    process.exit(1);
  }
  await start(config);
}
