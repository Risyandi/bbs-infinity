import { createWorldBody, idParams, world, worldSummaryList } from './schemas.js';

/**
 * Registers world endpoints. Handlers only translate HTTP into use-case calls.
 * @param {import('fastify').FastifyInstance} app
 * @param {{
 *   listWorlds: () => Promise<unknown>,
 *   getWorld: (id: string) => Promise<unknown>,
 *   createWorld: (intent: string) => Promise<unknown>
 * }} useCases
 */
export function registerWorldRoutes(app, { listWorlds, getWorld, createWorld }) {
  app.get('/api/worlds', { schema: { response: { 200: worldSummaryList } } }, () => listWorlds());

  app.get(
    '/api/worlds/:id',
    { schema: { params: idParams, response: { 200: world } } },
    (request) => getWorld(request.params.id),
  );

  app.post(
    '/api/worlds',
    { schema: { body: createWorldBody, response: { 201: world } } },
    async (request, reply) => {
      const created = await createWorld(request.body.intent);
      return reply.code(201).send(created);
    },
  );
}
