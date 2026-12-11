/**
 * Port: read-only access to the listed BBS systems.
 * @typedef {Object} BbsDirectoryReader
 * @property {() => Promise<readonly import('../domain/bbs.js').BbsEntry[]>} list All entries, in list order.
 * @property {(id: string) => Promise<import('../domain/bbs.js').BbsEntry | undefined>} findById
 * @property {() => import('../domain/bbs.js').BbsDirectorySource} source Where the data came from.
 */

export {};
