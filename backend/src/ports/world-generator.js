/**
 * Port: turns a user intent into raw world data, for example by calling an LLM.
 * The output is untrusted. Pass it through parseWorld before use.
 * @typedef {Object} WorldGenerator
 * @property {(intent: string) => Promise<unknown>} generate
 */

export {};
