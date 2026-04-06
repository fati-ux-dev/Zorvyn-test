const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../config/database');
const ApiError = require('../../utils/ApiError');

const SALT_ROUNDS = 12;

/**
 * Register a new user.
 * Only admins can pass a non-default role via the request body;
 * the auth controller handles that guard before calling this service.
 */
const register = (name, email, password, role = 'viewer') => {
  // Check for duplicate email
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    throw ApiError.conflict(`A user with email '${email}' already exists`);
  }

  const password_hash = bcrypt.hashSync(password, SALT_ROUNDS);

  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`
    )
    .run(name, email, password_hash, role);

  const user = db.prepare('SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
  return user;
};

/**
 * Verify credentials and return a JWT if valid.
 */
const login = (email, password) => {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    // Deliberately vague — don't reveal whether the email exists
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (!user.is_active) {
    throw ApiError.forbidden('Your account has been deactivated. Contact an admin.');
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  const { password_hash, ...safeUser } = user;
  return { user: safeUser, token };
};

module.exports = { register, login };
