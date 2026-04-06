const express = require('express');
const router = express.Router();
const dashboardController = require('./dashboard.controller');
const { authenticate } = require('../../middleware/auth');
const { analystOrAbove } = require('../../middleware/rbac');

// GET /api/dashboard/summary — all authenticated roles
router.get('/summary', authenticate, dashboardController.getSummary);

// GET /api/dashboard/by-category — all authenticated roles
router.get('/by-category', authenticate, dashboardController.getByCategory);

// GET /api/dashboard/recent — all authenticated roles (?limit=10)
router.get('/recent', authenticate, dashboardController.getRecentActivity);

// GET /api/dashboard/trends/monthly — analyst + admin only (?months=12)
router.get('/trends/monthly', authenticate, analystOrAbove, dashboardController.getMonthlyTrends);

// GET /api/dashboard/trends/weekly — analyst + admin only (?weeks=8)
router.get('/trends/weekly', authenticate, analystOrAbove, dashboardController.getWeeklyTrends);

module.exports = router;
