/**
 * Storage boundary for a personal dial list. A future account-backed adapter can
 * implement the same contract without changing domain state functions.
 * @typedef {Object} PersonalDialListStore
 * @property {() => import('../domain/personal-dial-list.js').DialListState} load
 * @property {(state: import('../domain/personal-dial-list.js').DialListState) => boolean} save
 * @property {() => boolean} clear
 */

export {};
