require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const path    = require('path');

// ── Route modules ──────────────────────────────────────────────────────────────
const authRoutes      = require('./modules/auth/auth.routes');
const usersRoutes     = require('./modules/users/users.routes');
const recordsRoutes   = require('./modules/records/records.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');

// ── Middleware ─────────────────────────────────────────────────────────────────
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ── Global middleware ──────────────────────────────────────────────────────────

// CORS — configure origin via CORS_ORIGIN env var, defaults to * for development
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));

// Parse JSON bodies (limit 10kb to prevent payload abuse)
app.use(express.json({ limit: '10kb' }));

// Parse URL-encoded bodies (e.g. form submissions)
app.use(express.urlencoded({ extended: false }));

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ── API routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/users',     usersRoutes);
app.use('/api/records',   recordsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// ── Static files (Frontend) ────────────────────────────────────────────────────
const publicPath = path.join(__dirname, '..', 'public');
console.log(`[App] Serving static files from: ${publicPath}`);
app.use(express.static(publicPath));


// ── 404 handler — catches any unregistered route ───────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ── Global error handler (must be last) ───────────────────────────────────────
app.use(errorHandler);

module.exports = app;
