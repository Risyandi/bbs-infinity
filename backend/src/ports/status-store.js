/**
 * Reachability of one BBS, as last measured.
 * @typedef {Object} BbsStatus
 * @property {'online' | 'offline'} state
 * @property {string} checkedAt ISO timestamp.
 */

/**
 * Port: last known reachability per BBS id.
 * @typedef {Object} StatusStore
 * @property {(id: string) => BbsStatus | undefined} get
 * @property {(id: string, status: BbsStatus) => void} set
 */

/**
 * Port: checks whether a TCP service accepts connections.
 * @typedef {Object} ReachabilityProbe
 * @property {(endpoint: import('../domain/bbs.js').Endpoint) => Promise<boolean>} isReachable
 *   Resolves true when the service accepted a connection. Never rejects.
 */

export {};
