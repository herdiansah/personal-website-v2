const express = require('express');
const router = express.Router();
const {
  getOverallAnalytics,
  getProjectAnalytics,
  getDashboardData
} = require('../controllers/analyticsController');

// GET /api/analytics/overall - Get overall analytics
router.get('/overall', getOverallAnalytics);

// GET /api/analytics/dashboard - Get dashboard data
router.get('/dashboard', getDashboardData);

// GET /api/analytics/project/:projectId - Get project-specific analytics
router.get('/project/:projectId', getProjectAnalytics);

module.exports = router;