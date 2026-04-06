const ApiError = require('../utils/ApiError');

/**
 * Global Express error-handling middleware.
 * Must be registered last with app.use().
 *
 * Handles:
 *   - Operational ApiErrors (thrown intentionally by services/controllers)
 *   - Unexpected programmer errors (logged, but a generic 500 is returned)
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Known, intentional error
  if (err instanceof ApiError && err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors.length > 0 ? err.errors : undefined,
    });
  }

  // Unexpected error — log it and return a generic 500
  console.error('Unhandled error:', err);

  return res.status(500).json({
    success: false,
    statusCode: 500,
    message: 'An unexpected internal error occurred. Please try again later.',
  });
};

module.exports = errorHandler;
