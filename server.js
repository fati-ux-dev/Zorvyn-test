require('dotenv').config();

// Bootstrap the database (creates tables if they don't exist)
require('./src/config/database');

const app  = require('./src/app');
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`\n🚀  Finance Dashboard API`);
  console.log(`   Listening on  → http://localhost:${PORT}`);
  console.log(`   Health check  → http://localhost:${PORT}/health`);
  console.log(`   Environment   → ${process.env.NODE_ENV || 'development'}\n`);
});

// ── Graceful shutdown ──────────────────────────────────────────────────────────
const shutdown = (signal) => {
  console.log(`\n[server] ${signal} received — shutting down gracefully…`);
  server.close(() => {
    console.log('[server] HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
