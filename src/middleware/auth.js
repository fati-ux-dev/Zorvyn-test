const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const db = require('../config/database');

/**
 * Authentication middleware.
 * Verifies the Bearer JWT in the Authorization header, then attaches
 * the full user record to req.user for downstream use.
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('No token provided. Use Authorization: Bearer <token>');
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      // Misconfiguration — this should never reach production
      throw ApiError.internal('JWT_SECRET is not configured');
    }

    let payload;
    try {
      payload = jwt.verify(token, secret);
    } catch (jwtErr) {
      if (jwtErr.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('Token has expired. Please login again.');
      }
      throw ApiError.unauthorized('Invalid token.');
    }

    // Load fresh user from DB on every request — ensures deactivated accounts
    // are rejected even if they still hold a valid token
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);

    if (!user) {
      throw ApiError.unauthorized('User associated with this token no longer exists.');
    }

    if (!user.is_active) {
      throw ApiError.forbidden('Your account has been deactivated. Contact an admin.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
