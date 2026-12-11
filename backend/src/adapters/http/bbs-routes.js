import { bbsDetail, bbsFacets, bbsIdParams, bbsListQuery, bbsPage } from './bbs-schemas.js';

/**
 * Registers the BBS directory endpoints. Handlers only translate HTTP into use-case calls.
 * @param {import('fastify').FastifyInstance} app
 * @param {{
 *   listBbs: (query: object) => Promise<unknown>,
 *   getBbs: (id: string) => Promise<unknown>,
 *   getBbsFacets: () => Promise<unknown>
 * }} useCases
 */
export function registerBbsRoutes(app, { listBbs, getBbs, getBbsFacets }) {
  app.get(
    '/api/bbs',
    { schema: { querystring: bbsListQuery, response: { 200: bbsPage } } },
    (request) => listBbs(/** @type {object} */ (request.query)),
  );

  app.get('/api/bbs/facets', { schema: { response: { 200: bbsFacets } } }, () => getBbsFacets());

  app.get(
    '/api/bbs/:id',
    { schema: { params: bbsIdParams, response: { 200: bbsDetail } } },
    (request) => getBbs(/** @type {{ id: string }} */ (request.params).id),
  );
}
