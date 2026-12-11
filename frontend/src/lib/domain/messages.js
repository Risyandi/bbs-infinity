/**
 * Turns an API error code into a sentence the visitor can act on.
 * Pure function: no framework or network imports.
 * @param {{ code?: string }} error
 * @returns {string}
 */
export function describeError(error) {
	switch (error.code) {
		case 'WORLD_NOT_FOUND':
			return 'That world does not exist. Pick one of the demo worlds instead.';
		case 'WORLD_CONFLICT':
			return 'A world with that name already exists. Try a different intent.';
		case 'INVALID_INTENT':
			return 'Describe your intent in 1 to 500 characters.';
		case 'GENERATOR_UNAVAILABLE':
			return 'World generation is not configured yet. Explore the demo worlds instead.';
		case 'INVALID_WORLD':
			return 'The generated world did not pass validation. Try a different intent.';
		case 'NETWORK_ERROR':
			return 'Cannot reach the BBS server. Check that the backend is running.';
		case 'BBS_NOT_FOUND':
			return 'That BBS is not in the directory. Search the directory instead.';
		case 'VALIDATION_ERROR':
			return 'Those search filters are not valid. Clear them and try again.';
		case 'RATE_LIMITED':
			return 'Too many requests. Wait a minute and try again.';
		default:
			return 'Something went wrong. Try again.';
	}
}
