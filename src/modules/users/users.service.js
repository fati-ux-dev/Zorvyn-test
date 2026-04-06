const bcrypt = require('bcryptjs');
const db = require('../../config/database');
const ApiError = require('../../utils/ApiError');

const SALT_ROUNDS = 12;

/** Strip password_hash from a user row before returning it. */
const sanitize = (user) => {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
};

/**
 * List all users (non-deleted).
 * Supports optional ?role= filter.
 */
const listUsers = (filters = {}) => {
  let query = 'SELECT * FROM users';
  const params = [];

  if (filters.role) {
    query += ' WHERE role = ?';
    params.push(filters.role);
  }

  query += ' ORDER BY created_at DESC';
  const rows = db.prepare(query).all(...params);
  return rows.map(sanitize);
};

/**
 * Get a single user by ID.
 */
const getUserById = (id) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) throw ApiError.notFound('User');
  return sanitize(user);
};

/**
 * Create a user with a specified role (admin-only action).
 */
const createUser = (name, email, password, role) => {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) throw ApiError.conflict(`A user with email '${email}' already exists`);

  const password_hash = bcrypt.hashSync(password, SALT_ROUNDS);
  const result = db
    .prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`)
    .run(name, email, password_hash, role);

  return sanitize(
    db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid)
  );
};

/**
 * Update name, email, and/or role of a user.
 */
const updateUser = (id, updates) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) throw ApiError.notFound('User');

  // If email is being changed, check no one else already has it
  if (updates.email && updates.email !== user.email) {
    const conflict = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(updates.email, id);
    if (conflict) throw ApiError.conflict(`Email '${updates.email}' is already in use`);
  }

  const fields = [];
  const params = [];

  if (updates.name)  { fields.push('name = ?');  params.push(updates.name); }
  if (updates.email) { fields.push('email = ?'); params.push(updates.email); }
  if (updates.role)  { fields.push('role = ?');  params.push(updates.role); }

  if (fields.length === 0) throw ApiError.badRequest('No valid fields to update');

  params.push(id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return sanitize(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
};

/**
 * Activate or deactivate a user account.
 * Prevents an admin from deactivating their own account.
 */
const setUserStatus = (id, isActive, requesterId) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) throw ApiError.notFound('User');

  if (id === requesterId && !isActive) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);

  return sanitize(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
};

module.exports = { listUsers, getUserById, createUser, updateUser, setUserStatus };
