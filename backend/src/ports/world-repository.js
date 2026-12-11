/**
 * Port: storage for worlds. Adapters implement it, for example in memory or in a database.
 * @typedef {Object} WorldRepository
 * @property {() => Promise<import('../domain/world.js').World[]>} list
 * @property {(id: string) => Promise<import('../domain/world.js').World | undefined>} findById
 * @property {(world: import('../domain/world.js').World) => Promise<void>} save
 */

export {};
