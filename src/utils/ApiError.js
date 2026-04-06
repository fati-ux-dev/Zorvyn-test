/**
 * ApiError — a custom error class that carries an HTTP status code.
 * Throw this anywhere in services/controllers; the global error handler
 * will pick it up and send the right response.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode  HTTP status code (e.g. 400, 403, 404)
   * @param {string} message     Human-readable error message
   * @param {any[]}  [errors]    Optional array of validation sub-errors
   */
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true; // marks intentional, catchable errors
    Error.captureStackTrace(this, this.constructor);
  }

  // ── Convenience factories ──────────────────────────────────────────────────

  static badRequest(message, errors = []) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Unauthorized') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'Forbidden — insufficient permissions') {
    return new ApiError(403, message);
  }

  static notFound(resource = 'Resource') {
    return new ApiError(404, `${resource} not found`);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }

  static internal(message = 'Internal server error') {
    return new ApiError(500, message);
  }
}

module.exports = ApiError;
