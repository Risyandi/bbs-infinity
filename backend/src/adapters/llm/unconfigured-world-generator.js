import { GeneratorUnavailableError } from '../../application/errors.js';

/**
 * Placeholder generator used until an LLM provider is chosen. Every call fails
 * with GeneratorUnavailableError, which the HTTP layer returns as 503.
 * @returns {import('../../ports/world-generator.js').WorldGenerator}
 */
export function createUnconfiguredWorldGenerator() {
  return {
    async generate() {
      throw new GeneratorUnavailableError();
    },
  };
}
