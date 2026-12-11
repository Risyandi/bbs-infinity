import { WorldNotFoundError } from './errors.js';

/**
 * @param {{ worlds: import('../ports/world-repository.js').WorldRepository }} deps
 * @returns {(id: string) => Promise<import('../domain/world.js').World>}
 */
export function createGetWorld({ worlds }) {
  return async function getWorld(id) {
    const world = await worlds.findById(id);
    if (!world) {
      throw new WorldNotFoundError(id);
    }
    return world;
  };
}
