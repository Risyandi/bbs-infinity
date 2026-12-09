/**
 * Registers the health check route. Adapter layer: HTTP only, no business rules.
 * @param {import('fastify').FastifyInstance} app
 */
export function registerHealthRoutes(app) {
  app.get(
    '/health',
    {
      schema: {
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string' },
            },
            required: ['status'],
          },
        },
      },
    },
    async () => ({ status: 'ok' }),
  );
}
