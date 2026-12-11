const statusResponse = {
  type: 'object',
  properties: {
    status: { type: 'string' },
  },
  required: ['status'],
};

/** Probes are frequent and carry no user data, so they skip request logs and rate limits. */
const probeConfig = { logLevel: 'silent', config: { rateLimit: false } };

/**
 * Registers liveness and readiness routes. Adapter layer: HTTP only, no business rules.
 * `/health` answers while the process runs. `/ready` answers 503 while the server
 * is shutting down, so a load balancer stops sending new traffic.
 * @param {import('fastify').FastifyInstance} app
 * @param {{ isReady: () => boolean }} readiness
 */
export function registerHealthRoutes(app, { isReady }) {
  app.get('/health', { ...probeConfig, schema: { response: { 200: statusResponse } } }, async () => ({
    status: 'ok',
  }));

  app.get(
    '/ready',
    { ...probeConfig, schema: { response: { 200: statusResponse, 503: statusResponse } } },
    async (_request, reply) => {
      if (!isReady()) {
        return reply.code(503).send({ status: 'shutting_down' });
      }
      return { status: 'ready' };
    },
  );
}
