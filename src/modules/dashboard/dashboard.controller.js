const dashboardService = require('./dashboard.service');

/**
 * GET /api/dashboard/summary
 * All roles — total income, expenses, net balance, record count.
 */
const getSummary = (req, res, next) => {
  try {
    const data = dashboardService.getSummary();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/by-category
 * All roles — totals grouped by category and type.
 */
const getByCategory = (req, res, next) => {
  try {
    const data = dashboardService.getByCategory();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/trends/monthly
 * Analyst + Admin — monthly income vs expense (last 24 months by default).
 * Optional query param: ?months=12
 */
const getMonthlyTrends = (req, res, next) => {
  try {
    const months = Math.min(Math.max(parseInt(req.query.months) || 24, 1), 36);
    const data = dashboardService.getMonthlyTrends(months);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/trends/weekly
 * Analyst + Admin — weekly income vs expense (last 8 weeks by default).
 * Optional query param: ?weeks=4
 */
const getWeeklyTrends = (req, res, next) => {
  try {
    const weeks = Math.min(Math.max(parseInt(req.query.weeks) || 8, 1), 52);
    const data = dashboardService.getWeeklyTrends(weeks);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/dashboard/recent
 * All roles — last 10 records with creator name.
 * Optional query param: ?limit=5
 */
const getRecentActivity = (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
    const data = dashboardService.getRecentActivity(limit);
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, getByCategory, getMonthlyTrends, getWeeklyTrends, getRecentActivity };
