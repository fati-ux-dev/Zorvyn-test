const express = require('express');
const router = express.Router();
const recordsController = require('./records.controller');
const { authenticate } = require('../../middleware/auth');
const { adminOnly } = require('../../middleware/rbac');

// ── Read routes — all authenticated roles ──────────────────────────────────────

// GET /api/records  (supports ?type, ?category, ?from, ?to, ?page, ?limit)
router.get('/', authenticate, recordsController.listRecords);

// GET /api/records/:id
router.get('/:id', authenticate, recordsController.getRecordById);

// ── Write routes — admin only ──────────────────────────────────────────────────

// POST /api/records
router.post('/', authenticate, adminOnly, recordsController.createRecord);

// PUT /api/records/:id
router.put('/:id', authenticate, adminOnly, recordsController.updateRecord);

// DELETE /api/records/:id  (soft delete)
router.delete('/:id', authenticate, adminOnly, recordsController.deleteRecord);

module.exports = router;
