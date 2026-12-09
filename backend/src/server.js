import { pathToFileURL } from 'node:url';
import Fastify from 'fastify';
import { registerHealthRoutes } from './adapters/http/health-route.js';

/**
 * Builds the Fastify app. This is the composition root: adapters are wired
 * here, and use cases receive their ports from here.
 * @param {{ logger?: boolean }} [options]
 * @returns {import('fastify').FastifyInstance}
 */
export function buildServer(options = {}) {
  const app = Fastify({ logger: options.logger ?? false });
  registerHealthRoutes(app);
  return app;
}

// Start the server only when this file is run directly, not when it is imported.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  const app = buildServer({ logger: true });
  try {
    await app.listen({ port, host });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}
