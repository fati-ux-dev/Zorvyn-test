/**
 * seed.js — Populates the database with demo users and financial records.
 *
 * Run once before testing:
 *   node seed.js
 *
 * Safe to re-run: existing data is cleared first so results are deterministic.
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const db     = require('./src/config/database');

const SALT_ROUNDS = 12;

console.log('\n🌱  Seeding database…\n');

// ── Wipe existing data (order matters for FK constraints) ─────────────────────
db.exec('DELETE FROM financial_records');
db.exec('DELETE FROM users');
// Reset auto-increment counters
db.exec("DELETE FROM sqlite_sequence WHERE name IN ('users','financial_records')");

// ── Users ─────────────────────────────────────────────────────────────────────
const insertUser = db.prepare(`
  INSERT INTO users (name, email, password_hash, role, is_active)
  VALUES (?, ?, ?, ?, ?)
`);

const users = [
  { name: 'Alice Admin',    email: 'admin@demo.com',    password: 'Admin1234!',   role: 'admin',   is_active: 1 },
  { name: 'Ana Analyst',    email: 'analyst@demo.com',  password: 'Analyst1234!', role: 'analyst', is_active: 1 },
  { name: 'Victor Viewer',  email: 'viewer@demo.com',   password: 'Viewer1234!',  role: 'viewer',  is_active: 1 },
  { name: 'Inactive User',  email: 'inactive@demo.com', password: 'Inactive123!', role: 'viewer',  is_active: 0 },
];

const insertedUsers = {};
for (const u of users) {
  const hash   = bcrypt.hashSync(u.password, SALT_ROUNDS);
  const result = insertUser.run(u.name, u.email, hash, u.role, u.is_active);
  insertedUsers[u.role] = result.lastInsertRowid;
  console.log(`  ✅ Created ${u.role.padEnd(8)} — ${u.email}  (password: ${u.password})`);
}

// ── Financial records ─────────────────────────────────────────────────────────
const insertRecord = db.prepare(`
  INSERT INTO financial_records (amount, type, category, date, description, created_by)
  VALUES (?, ?, ?, ?, ?, ?)
`);

const adminId = insertedUsers['admin'];

// ── Date Utility ─────────────────────────────────────────────────────────────
function getPastMonthDate(monthsAgo, day = 15) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dayStr = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dayStr}`;
}

const records = [
  // ── Last 12 Months ────────────────────────────────────────────────────────
  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(0, 1),  description: 'Monthly salary — Current' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(0, 10), description: 'Office rent — Current' },
  { amount: 450,   type: 'expense', category: 'Utilities',    date: getPastMonthDate(0, 12), description: 'Electricity & internet' },
  { amount: 3200,  type: 'income',  category: 'Freelance',    date: getPastMonthDate(0, 20), description: 'Freelance project — Current' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(1, 5),  description: 'Monthly salary — M-1' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(1, 10), description: 'Office rent — M-1' },
  { amount: 620,   type: 'expense', category: 'Software',     date: getPastMonthDate(1, 14), description: 'SaaS subscriptions' },
  { amount: 5500,  type: 'income',  category: 'Consulting',   date: getPastMonthDate(1, 22), description: 'Consulting' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(2, 5),  description: 'Monthly salary — M-2' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(2, 10), description: 'Office rent — M-2' },
  { amount: 2800,  type: 'expense', category: 'Equipment',    date: getPastMonthDate(2, 15), description: 'New monitors' },
  { amount: 12000, type: 'income',  category: 'Investment',   date: getPastMonthDate(2, 18), description: 'Dividends' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(3, 5),  description: 'Monthly salary — M-3' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(3, 10), description: 'Office rent — M-3' },
  { amount: 4100,  type: 'income',  category: 'Freelance',    date: getPastMonthDate(3, 17), description: 'Freelance project' },
  { amount: 980,   type: 'expense', category: 'Software',     date: getPastMonthDate(3, 22), description: 'Annual license' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(4, 5),  description: 'Monthly salary — M-4' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(4, 10), description: 'Office rent — M-4' },
  { amount: 7200,  type: 'income',  category: 'Consulting',   date: getPastMonthDate(4, 19), description: 'Tech audit' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(5, 5),  description: 'Monthly salary — M-5' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(5, 10), description: 'Office rent — M-5' },
  { amount: 15000, type: 'income',  category: 'Investment',   date: getPastMonthDate(5, 15), description: 'Mid-year dividend' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(6, 5),  description: 'Monthly salary — M-6' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(6, 10), description: 'Office rent — M-6' },
  { amount: 2900,  type: 'income',  category: 'Freelance',    date: getPastMonthDate(6, 22), description: 'Freelance' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(7, 5),  description: 'Monthly salary — M-7' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(7, 10), description: 'Office rent — M-7' },
  { amount: 6000,  type: 'income',  category: 'Consulting',   date: getPastMonthDate(7, 18), description: 'Workshop' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(8, 5),  description: 'Monthly salary — M-8' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(8, 10), description: 'Office rent — M-8' },
  { amount: 18000, type: 'income',  category: 'Investment',   date: getPastMonthDate(8, 12), description: 'Q3 dividend' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(9, 5),  description: 'Monthly salary — M-9' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(9, 10), description: 'Office rent — M-9' },
  { amount: 5500,  type: 'income',  category: 'Freelance',    date: getPastMonthDate(9, 19), description: 'Freelance' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(10, 5), description: 'Monthly salary — M-10' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(10, 10), description: 'Office rent — M-10' },
  { amount: 4800,  type: 'income',  category: 'Consulting',   date: getPastMonthDate(10, 17), description: 'Year-end review' },

  { amount: 8500,  type: 'income',  category: 'Salary',      date: getPastMonthDate(11, 5), description: 'Monthly salary — M-11' },
  { amount: 1200,  type: 'expense', category: 'Rent',        date: getPastMonthDate(11, 10), description: 'Office rent — M-11' },
  { amount: 20000, type: 'income',  category: 'Investment',   date: getPastMonthDate(11, 15), description: 'Year-end dividend' },
];

for (const r of records) {
  insertRecord.run(r.amount, r.type, r.category, r.date, r.description, adminId);
}

console.log(`\n  ✅ Inserted ${records.length} financial records\n`);

// ── Summary ───────────────────────────────────────────────────────────────────
const summary = db
  .prepare(`
    SELECT
      SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expenses
    FROM financial_records
  `)
  .get();

console.log('📊  Seed Summary');
console.log(`   Total income:   $${summary.income.toLocaleString()}`);
console.log(`   Total expenses: $${summary.expenses.toLocaleString()}`);
console.log(`   Net balance:    $${(summary.income - summary.expenses).toLocaleString()}`);
console.log('\n✅  Database seeded successfully!\n');
console.log('   Test credentials:');
console.log('   admin@demo.com   / Admin1234!     (admin)');
console.log('   analyst@demo.com / Analyst1234!   (analyst)');
console.log('   viewer@demo.com  / Viewer1234!    (viewer)\n');
