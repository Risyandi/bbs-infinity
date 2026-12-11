/**
 * Port: opens a byte stream to a remote terminal service. The telnet adapter
 * implements it today. An SSH adapter can implement it in the next phase.
 *
 * @typedef {Object} TerminalConnection
 * @property {(bytes: Uint8Array) => void} write Sends keystrokes. Protocol framing is the adapter's job.
 * @property {(listener: (bytes: Uint8Array) => void) => void} onData Clean output bytes for the screen.
 * @property {(listener: () => void) => void} onClose Called once, when the remote side closes or fails.
 * @property {() => void} pause Stops reading from the remote side (backpressure).
 * @property {() => void} resume
 * @property {() => void} close Closes the connection. Safe to call more than once.
 *
 * @typedef {Object} TerminalConnector
 * @property {(endpoint: import('../domain/bbs.js').Endpoint, options: { timeoutMs: number }) => Promise<TerminalConnection>} connect
 *   Rejects with an error whose `code` is ADDRESS_BLOCKED, CONNECT_TIMEOUT, or HOST_UNREACHABLE.
 */

export {};
