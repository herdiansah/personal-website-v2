const { query } = require('../config/database');

// Get overall analytics
async function getOverallAnalytics(req, res) {
  try {
    const stats = await query(`
      SELECT
        COUNT(DISTINCT pa.project_id) as total_projects_viewed,
        COUNT(*) as total_views,
        COUNT(DISTINCT pa.ip_address) as unique_visitors,
        COUNT(CASE WHEN pa.viewed_at > DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 1 END) as views_today,
        COUNT(CASE WHEN pa.viewed_at > DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as views_this_week,
        COUNT(CASE WHEN pa.viewed_at > DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as views_this_month
      FROM project_analytics pa
    `);

    const topProjects = await query(`
      SELECT
        p.title,
        p.slug,
        COUNT(pa.id) as view_count,
        MAX(pa.viewed_at) as last_viewed
      FROM projects p
      JOIN project_analytics pa ON p.id = pa.project_id
      WHERE p.is_published = TRUE
      GROUP BY p.id, p.title, p.slug
      ORDER BY view_count DESC
      LIMIT 5
    `);

    const recentViews = await query(`
      SELECT
        p.title,
        p.slug,
        pa.ip_address,
        pa.referrer,
        pa.viewed_at
      FROM project_analytics pa
      JOIN projects p ON pa.project_id = p.id
      WHERE p.is_published = TRUE
      ORDER BY pa.viewed_at DESC
      LIMIT 10
    `);

    res.json({
      stats: stats[0],
      top_projects: topProjects,
      recent_views: recentViews
    });
  } catch (error) {
    console.error('Error fetching overall analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics',
      message: error.message
    });
  }
}

// Get project-specific analytics
async function getProjectAnalytics(req, res) {
  try {
    const { projectId } = req.params;
    const { period = '30d' } = req.query;

    let dateFilter;
    switch (period) {
      case '7d':
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 7 DAY)';
        break;
      case '30d':
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 30 DAY)';
        break;
      case '90d':
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 90 DAY)';
        break;
      default:
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 30 DAY)';
    }

    // Validate project exists
    const project = await query('SELECT title, slug FROM projects WHERE id = ? AND is_published = TRUE', [projectId]);
    if (project.length === 0) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist or is not published'
      });
    }

    // Project stats
    const stats = await query(`
      SELECT
        COUNT(*) as total_views,
        COUNT(DISTINCT ip_address) as unique_visitors,
        COUNT(CASE WHEN viewed_at > ${dateFilter} THEN 1 END) as recent_views,
        MAX(viewed_at) as last_viewed
      FROM project_analytics
      WHERE project_id = ?
    `, [projectId]);

    // Daily views for the period
    const dailyViews = await query(`
      SELECT
        DATE(viewed_at) as date,
        COUNT(*) as views,
        COUNT(DISTINCT ip_address) as unique_visitors
      FROM project_analytics
      WHERE project_id = ? AND viewed_at > ${dateFilter}
      GROUP BY DATE(viewed_at)
      ORDER BY date DESC
    `, [projectId]);

    // Top referrers
    const topReferrers = await query(`
      SELECT
        referrer,
        COUNT(*) as view_count
      FROM project_analytics
      WHERE project_id = ? AND referrer IS NOT NULL AND referrer != ''
      GROUP BY referrer
      ORDER BY view_count DESC
      LIMIT 10
    `, [projectId]);

    res.json({
      project: project[0],
      stats: stats[0],
      daily_views: dailyViews,
      top_referrers: topReferrers
    });
  } catch (error) {
    console.error('Error fetching project analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch project analytics',
      message: error.message
    });
  }
}

// Get analytics dashboard data
async function getDashboardData(req, res) {
  try {
    const { period = '30d' } = req.query;

    let dateFilter;
    switch (period) {
      case '7d':
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 7 DAY)';
        break;
      case '30d':
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 30 DAY)';
        break;
      case '90d':
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 90 DAY)';
        break;
      default:
        dateFilter = 'DATE_SUB(NOW(), INTERVAL 30 DAY)';
    }

    // Overall stats
    const overallStats = await query(`
      SELECT
        COUNT(*) as total_views,
        COUNT(DISTINCT ip_address) as unique_visitors,
        COUNT(DISTINCT project_id) as projects_viewed,
        COUNT(CASE WHEN viewed_at > ${dateFilter} THEN 1 END) as period_views
      FROM project_analytics
    `);

    // Project performance
    const projectPerformance = await query(`
      SELECT
        p.title,
        p.slug,
        COUNT(pa.id) as total_views,
        COUNT(CASE WHEN pa.viewed_at > ${dateFilter} THEN 1 END) as period_views,
        COUNT(DISTINCT pa.ip_address) as unique_visitors,
        p.created_at
      FROM projects p
      LEFT JOIN project_analytics pa ON p.id = pa.project_id
      WHERE p.is_published = TRUE
      GROUP BY p.id, p.title, p.slug, p.created_at
      ORDER BY period_views DESC, total_views DESC
    `);

    // Daily traffic
    const dailyTraffic = await query(`
      SELECT
        DATE(viewed_at) as date,
        COUNT(*) as views,
        COUNT(DISTINCT ip_address) as unique_visitors,
        COUNT(DISTINCT project_id) as projects_viewed
      FROM project_analytics
      WHERE viewed_at > ${dateFilter}
      GROUP BY DATE(viewed_at)
      ORDER BY date DESC
    `);

    // Technology interests (based on project technologies)
    const techInterests = await query(`
      SELECT
        t.name as technology,
        COUNT(DISTINCT pa.id) as view_count,
        COUNT(DISTINCT pa.ip_address) as unique_visitors
      FROM technologies t
      JOIN project_technologies pt ON t.id = pt.technology_id
      JOIN projects p ON pt.project_id = p.id
      JOIN project_analytics pa ON p.id = pa.project_id
      WHERE p.is_published = TRUE AND pa.viewed_at > ${dateFilter}
      GROUP BY t.id, t.name
      ORDER BY view_count DESC
      LIMIT 10
    `);

    res.json({
      overall_stats: overallStats[0],
      project_performance: projectPerformance,
      daily_traffic: dailyTraffic,
      technology_interests: techInterests
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard data',
      message: error.message
    });
  }
}

module.exports = {
  getOverallAnalytics,
  getProjectAnalytics,
  getDashboardData
};