import { parseWorld } from '../domain/world.js';
import { InvalidIntentError, WorldConflictError } from './errors.js';

export const INTENT_MAX_LENGTH = 500;

/**
 * Creates a world from a user intent. Generator output is untrusted, so it is
 * validated before it is saved.
 * @param {{
 *   worlds: import('../ports/world-repository.js').WorldRepository,
 *   generator: import('../ports/world-generator.js').WorldGenerator
 * }} deps
 * @returns {(intent: string) => Promise<import('../domain/world.js').World>}
 */
export function createCreateWorld({ worlds, generator }) {
  return async function createWorld(intent) {
    const text = typeof intent === 'string' ? intent.trim() : '';
    if (text.length === 0 || text.length > INTENT_MAX_LENGTH) {
      throw new InvalidIntentError(INTENT_MAX_LENGTH);
    }

    const raw = await generator.generate(text);
    const world = parseWorld(raw);

    if (await worlds.findById(world.id)) {
      throw new WorldConflictError(world.id);
    }
    await worlds.save(world);
    return world;
  };
}
