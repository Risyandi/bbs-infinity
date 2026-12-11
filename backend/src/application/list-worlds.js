import { toSummary } from '../domain/world.js';

/**
 * @param {{ worlds: import('../ports/world-repository.js').WorldRepository }} deps
 * @returns {() => Promise<Array<{ id: string, title: string, summary: string }>>}
 */
export function createListWorlds({ worlds }) {
  return async function listWorlds() {
    const all = await worlds.list();
    return all.map(toSummary);
  };
}
