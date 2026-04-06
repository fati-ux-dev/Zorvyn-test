const ApiError = require('../utils/ApiError');

// Role hierarchy — higher index = more permissions
const ROLE_LEVELS = { viewer: 0, analyst: 1, admin: 2 };

/**
 * Role-based access control guard factory.
 *
 * Usage:
 *   router.delete('/:id', authenticate, authorize('admin'), controller.delete)
 *   router.get('/trends', authenticate, authorize('analyst'), controller.trends)
 *
 * The guard allows access if the user's role level is >= the required role level.
 * This means an admin can access analyst-only routes, etc.
 *
 * @param  {...string} allowedRoles  Minimum role(s) required
 * @returns Express middleware
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    const userLevel = ROLE_LEVELS[req.user.role] ?? -1;

    // A user passes if their level is >= any of the allowed role levels
    const requiredLevel = Math.min(...allowedRoles.map((r) => ROLE_LEVELS[r] ?? Infinity));

    if (userLevel < requiredLevel) {
      return next(
        ApiError.forbidden(
          `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${req.user.role}`
        )
      );
    }

    next();
  };
};

/**
 * Convenience guard: admin only.
 */
const adminOnly = authorize('admin');

/**
 * Convenience guard: analyst or above.
 */
const analystOrAbove = authorize('analyst');

module.exports = { authorize, adminOnly, analystOrAbove };
