const STATUS_BY_CODE = Object.freeze({
  INVALID_INTENT: 400,
  WORLD_NOT_FOUND: 404,
  WORLD_CONFLICT: 409,
  INVALID_WORLD: 502,
  GENERATOR_UNAVAILABLE: 503,
});

/**
 * Maps any error to a JSON response. Unexpected errors are logged in full but
 * return a generic message, so internal details never reach the client.
 * @param {Error & { code?: string, statusCode?: number, validation?: unknown }} error
 * @param {import('fastify').FastifyRequest} request
 * @param {import('fastify').FastifyReply} reply
 */
export function handleHttpError(error, request, reply) {
  const mapped = mapError(error);
  if (mapped.status >= 500) {
    request.log.error(error);
  }
  return reply.code(mapped.status).send({
    error: { code: mapped.code, message: mapped.message },
  });
}

/**
 * @param {Error & { code?: string, statusCode?: number, validation?: unknown }} error
 * @returns {{ status: number, code: string, message: string }}
 */
function mapError(error) {
  if (error.validation) {
    return { status: 400, code: 'VALIDATION_ERROR', message: error.message };
  }
  if (error.code && STATUS_BY_CODE[error.code]) {
    return { status: STATUS_BY_CODE[error.code], code: error.code, message: error.message };
  }
  if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
    return { status: error.statusCode, code: 'REQUEST_ERROR', message: error.message };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Unexpected server error.' };
}
