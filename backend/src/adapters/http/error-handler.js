const STATUS_BY_CODE = Object.freeze({
  INVALID_INTENT: 400,
  WORLD_NOT_FOUND: 404,
  BBS_NOT_FOUND: 404,
  WORLD_CONFLICT: 409,
  INVALID_WORLD: 502,
  GENERATOR_UNAVAILABLE: 503,
});

/** Stable codes for client errors raised by Fastify or its plugins. */
const CODE_BY_STATUS = Object.freeze({
  404: 'NOT_FOUND',
  405: 'METHOD_NOT_ALLOWED',
  413: 'PAYLOAD_TOO_LARGE',
  414: 'URI_TOO_LONG',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  429: 'RATE_LIMITED',
});

/**
 * Maps any error to a JSON response. Unexpected errors are logged in full but
 * return a generic message, so internal details never reach the client.
 * Expected 5xx errors (a known code) are logged as warnings without a stack.
 * @param {Error & { code?: string, statusCode?: number, validation?: unknown }} error
 * @param {import('fastify').FastifyRequest} request
 * @param {import('fastify').FastifyReply} reply
 */
export function handleHttpError(error, request, reply) {
  const mapped = mapError(error);
  if (mapped.code === 'INTERNAL_ERROR') {
    request.log.error(error);
  } else if (mapped.status >= 500) {
    request.log.warn({ code: mapped.code }, mapped.message);
  }
  return reply.code(mapped.status).send({
    error: { code: mapped.code, message: mapped.message },
  });
}

/**
 * Replies to requests that match no route, in the same shape as other errors.
 * @param {import('fastify').FastifyRequest} _request
 * @param {import('fastify').FastifyReply} reply
 */
export function handleNotFound(_request, reply) {
  return reply.code(404).send({
    error: { code: 'NOT_FOUND', message: 'No route matches this request.' },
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
  const status = error.statusCode;
  if (status && status >= 400 && status < 500) {
    return { status, code: CODE_BY_STATUS[status] ?? 'REQUEST_ERROR', message: error.message };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Unexpected server error.' };
}
