import { pathToFileURL } from 'node:url';
import Fastify from 'fastify';
import { createCreateWorld } from './application/create-world.js';
import { createGetWorld } from './application/get-world.js';
import { createListWorlds } from './application/list-worlds.js';
import { createTemplateWorldGenerator } from './adapters/llm/template-world-generator.js';
import { createUnconfiguredWorldGenerator } from './adapters/llm/unconfigured-world-generator.js';
import { createInMemoryWorldRepository } from './adapters/persistence/in-memory-world-repository.js';
import { handleHttpError } from './adapters/http/error-handler.js';
import { registerHealthRoutes } from './adapters/http/health-route.js';
import { registerWorldRoutes } from './adapters/http/world-routes.js';
import { demoWorlds } from './data/demo-worlds.js';
import { parseWorld } from './domain/world.js';

/**
 * Builds the Fastify app. This is the composition root: adapters are created
 * here and injected into the use cases. Tests can pass their own `worlds` or `generator`.
 * @param {{
 *   logger?: boolean,
 *   worlds?: import('./ports/world-repository.js').WorldRepository,
 *   generator?: import('./ports/world-generator.js').WorldGenerator
 * }} [options]
 * @returns {import('fastify').FastifyInstance}
 */
export function buildServer({ logger = false, worlds, generator } = {}) {
  const repository = worlds ?? createInMemoryWorldRepository(demoWorlds.map((w) => parseWorld(w)));
  const worldGenerator = generator ?? createUnconfiguredWorldGenerator();

  const app = Fastify({ logger });
  app.setErrorHandler(handleHttpError);
  registerHealthRoutes(app);
  registerWorldRoutes(app, {
    listWorlds: createListWorlds({ worlds: repository }),
    getWorld: createGetWorld({ worlds: repository }),
    createWorld: createCreateWorld({ worlds: repository, generator: worldGenerator }),
  });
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

// Start the server only when this file is run directly, not when it is imported.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  const app = buildServer({ logger: true, generator: generatorFromName(process.env.WORLD_GENERATOR) });
  try {
    await app.listen({ port, host });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
