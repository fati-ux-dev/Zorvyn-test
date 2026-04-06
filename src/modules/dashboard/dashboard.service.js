const db = require('../../config/database');

/**
 * Overall financial summary.
 * Returns total income, total expenses, net balance, and record count.
 */
const getSummary = () => {
  const row = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
        COUNT(*) AS total_records
      FROM financial_records
      WHERE is_deleted = 0
    `)
    .get();

  return {
    total_income:   parseFloat(row.total_income.toFixed(2)),
    total_expenses: parseFloat(row.total_expenses.toFixed(2)),
    net_balance:    parseFloat((row.total_income - row.total_expenses).toFixed(2)),
    total_records:  row.total_records,
  };
};

/**
 * Totals broken down by category and type.
 * Useful for pie/bar charts on the dashboard.
 */
const getByCategory = () => {
  const rows = db
    .prepare(`
      SELECT
        category,
        type,
        ROUND(SUM(amount), 2) AS total,
        COUNT(*) AS count
      FROM financial_records
      WHERE is_deleted = 0
      GROUP BY category, type
      ORDER BY total DESC
    `)
    .all();

  return rows;
};

/**
 * @param {number} months - Number of months to include (default: 24)
 * Available to analyst role and above.
 * Includes gap filling to ensure every month in the range is represented.
 */
const getMonthlyTrends = (months = 24) => {
  const now = new Date();
  const startMonthDate = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const startMonthStr = startMonthDate.toISOString().slice(0, 10); // "YYYY-MM-01"

  // 1. Fetch existing data from DB
  const rows = db
    .prepare(`
      SELECT
        strftime('%Y-%m', date)                                             AS month,
        ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2)    AS income,
        ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2)    AS expenses,
        ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 2) AS net
      FROM financial_records
      WHERE is_deleted = 0
        AND date >= ?
      GROUP BY month
      ORDER BY month ASC
    `)
    .all(startMonthStr);

  // 2. Generate all months in the requested range to fill gaps
  const result = [];
  
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    
    // Find if we have data for this month
    const existing = rows.find(r => r.month === monthStr);
    
    if (existing) {
      result.push(existing);
    } else {
      result.push({
        month: monthStr,
        income: 0,
        expenses: 0,
        net: 0
      });
    }
  }

  return result;
};

/**
 * Weekly income vs expense trend for the past N weeks.
 * Available to analyst role and above.
 */
const getWeeklyTrends = (weeks = 8) => {
  const rows = db
    .prepare(`
      SELECT
        strftime('%Y-W%W', date)                                                  AS week,
        ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2)         AS income,
        ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2)         AS expenses,
        ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 2)   AS net
      FROM financial_records
      WHERE is_deleted = 0
        AND date >= date('now', ? || ' days')
      GROUP BY week
      ORDER BY week ASC
    `)
    .all(`-${weeks * 7}`);

  return rows;
};

/**
 * The N most recent (non-deleted) records ordered by date then created_at.
 * Default: last 10.
 */
const getRecentActivity = (limit = 10) => {
  return db
    .prepare(`
      SELECT r.*, u.name AS created_by_name
      FROM financial_records r
      JOIN users u ON r.created_by = u.id
      WHERE r.is_deleted = 0
      ORDER BY r.date DESC, r.created_at DESC
      LIMIT ?
    `)
    .all(limit);
};

module.exports = { getSummary, getByCategory, getMonthlyTrends, getWeeklyTrends, getRecentActivity };
