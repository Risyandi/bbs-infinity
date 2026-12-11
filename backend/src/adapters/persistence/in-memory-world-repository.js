/**
 * In-memory world storage. Copies cross the boundary so callers cannot
 * change stored worlds by mutating what they received.
 * @param {import('../../domain/world.js').World[]} [initialWorlds]
 * @returns {import('../../ports/world-repository.js').WorldRepository}
 */
export function createInMemoryWorldRepository(initialWorlds = []) {
  /** @type {Map<string, import('../../domain/world.js').World>} */
  const store = new Map(initialWorlds.map((world) => [world.id, structuredClone(world)]));

  return {
    async list() {
      return [...store.values()].map((world) => structuredClone(world));
    },
    async findById(id) {
      const world = store.get(id);
      return world ? structuredClone(world) : undefined;
    },
    async save(world) {
      store.set(world.id, structuredClone(world));
    },
  };
}
