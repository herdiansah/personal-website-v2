const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProject,
  getCategories,
  getTechnologies,
  trackProjectView
} = require('../controllers/projectController');
const { updateFallbackData } = require('../utils/fallbackDataUpdater');

// GET /api/projects - Get all projects with filtering and pagination
router.get('/', getProjects);

// GET /api/projects/categories - Get all project categories
router.get('/categories', getCategories);

// GET /api/projects/technologies - Get all technologies
router.get('/technologies', getTechnologies);

// GET /api/projects/:identifier - Get single project by ID or slug
router.get('/:identifier', getProject);

// POST /api/projects/:projectId/view - Track project view analytics
router.post('/:projectId/view', trackProjectView);

// POST /api/projects/update-fallback - Update fallback data manually (for admin use)
router.post('/update-fallback', async (req, res) => {
  try {
    const success = await updateFallbackData();
    if (success) {
      res.json({ message: 'Fallback data updated successfully', timestamp: new Date().toISOString() });
    } else {
      res.status(500).json({ error: 'Failed to update fallback data' });
    }
  } catch (error) {
    console.error('Error updating fallback data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;