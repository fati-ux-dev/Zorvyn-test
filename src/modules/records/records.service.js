const db = require('../../config/database');
const ApiError = require('../../utils/ApiError');

/**
 * List financial records with optional filters and pagination.
 * Soft-deleted records are always excluded.
 *
 * @param {object} filters  - type, category, from (date), to (date)
 * @param {number} page     - 1-indexed page number
 * @param {number} limit    - records per page (max 100)
 */
const listRecords = ({ type, category, from, to, page = 1, limit = 20 }) => {
  const conditions = ['is_deleted = 0'];
  const params = [];

  if (type)     { conditions.push('type = ?');       params.push(type); }
  if (category) { conditions.push('category LIKE ?'); params.push(`%${category}%`); }
  if (from)     { conditions.push('date >= ?');       params.push(from); }
  if (to)       { conditions.push('date <= ?');       params.push(to); }

  const where = `WHERE ${conditions.join(' AND ')}`;
  const offset = (page - 1) * limit;

  const total = db
    .prepare(`SELECT COUNT(*) as count FROM financial_records ${where}`)
    .get(...params).count;

  const records = db
    .prepare(`SELECT * FROM financial_records ${where} ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  return {
    data: records,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Get a single record by ID (excluding soft-deleted).
 */
const getRecordById = (id) => {
  const record = db
    .prepare('SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0')
    .get(id);
  if (!record) throw ApiError.notFound('Financial record');
  return record;
};

/**
 * Create a new financial record.
 */
const createRecord = ({ amount, type, category, date, description }, createdBy) => {
  const result = db
    .prepare(
      `INSERT INTO financial_records (amount, type, category, date, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(amount, type, category, date, description || '', createdBy);

  return db
    .prepare('SELECT * FROM financial_records WHERE id = ?')
    .get(result.lastInsertRowid);
};

/**
 * Update an existing financial record.
 * Only updates fields that are passed in.
 */
const updateRecord = (id, updates) => {
  const record = db
    .prepare('SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0')
    .get(id);
  if (!record) throw ApiError.notFound('Financial record');

  const fields = [];
  const params = [];

  if (updates.amount !== undefined)      { fields.push('amount = ?');      params.push(updates.amount); }
  if (updates.type !== undefined)        { fields.push('type = ?');        params.push(updates.type); }
  if (updates.category !== undefined)    { fields.push('category = ?');    params.push(updates.category); }
  if (updates.date !== undefined)        { fields.push('date = ?');        params.push(updates.date); }
  if (updates.description !== undefined) { fields.push('description = ?'); params.push(updates.description); }

  if (fields.length === 0) throw ApiError.badRequest('No valid fields to update');

  fields.push("updated_at = datetime('now')");
  params.push(id);

  db.prepare(`UPDATE financial_records SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return db.prepare('SELECT * FROM financial_records WHERE id = ?').get(id);
};

/**
 * Soft-delete a record (sets is_deleted = 1).
 * The row is retained in the database for audit / reporting purposes.
 */
const deleteRecord = (id) => {
  const record = db
    .prepare('SELECT * FROM financial_records WHERE id = ? AND is_deleted = 0')
    .get(id);
  if (!record) throw ApiError.notFound('Financial record');

  db.prepare("UPDATE financial_records SET is_deleted = 1, updated_at = datetime('now') WHERE id = ?").run(id);

  return { id, message: 'Record soft-deleted successfully' };
};

module.exports = { listRecords, getRecordById, createRecord, updateRecord, deleteRecord };
