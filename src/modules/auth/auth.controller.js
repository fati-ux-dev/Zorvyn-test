const authService = require('./auth.service');
const { validate, registerSchema, loginSchema } = require('../../utils/validators');

/**
 * POST /api/auth/register
 * Public — creates a new user with default role 'viewer'.
 * Admins can pass a custom role by registering via POST /api/users instead.
 */
const register = (req, res, next) => {
  try {
    const data = validate(registerSchema, req.body);
    // Public registration always produces a viewer; role override requires admin POST /users
    const user = authService.register(data.name, data.email, data.password, 'viewer');

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 */
const login = (req, res, next) => {
  try {
    const data = validate(loginSchema, req.body);
    const result = authService.login(data.email, data.password);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile (no password).
 */
const me = (req, res) => {
  const { password_hash, ...safeUser } = req.user;
  return res.status(200).json({
    success: true,
    data: safeUser,
  });
};

module.exports = { register, login, me };
