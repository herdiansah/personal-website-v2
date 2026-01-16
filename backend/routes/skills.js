const express = require('express');
const router = express.Router();
const { getSkills, getSkillCategories } = require('../controllers/skillController');

// GET /api/skills - Get all skills
router.get('/', getSkills);

// GET /api/skills/categories - Get skill categories
router.get('/categories', getSkillCategories);

module.exports = router;