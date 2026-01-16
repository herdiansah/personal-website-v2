const { query, findOne, findMany, insert, update, remove } = require('../config/database');

// Get all skills
async function getSkills(req, res) {
  try {
    const { category, active = true } = req.query;

    let whereConditions = ['is_active = ?'];
    // Convert boolean to integer for database compatibility
    let queryParams = [active !== 'false' ? 1 : 0];

    if (category) {
      whereConditions.push('category = ?');
      queryParams.push(category);
    }

    const whereClause = whereConditions.join(' AND ');

    const skillsQuery = `
      SELECT id, name, icon, proficiency_level, category, display_order
      FROM skills
      WHERE ${whereClause}
      ORDER BY display_order ASC, name ASC
    `;

    const skills = await query(skillsQuery, queryParams);

    // Group skills by category
    const skillsByCategory = skills.reduce((acc, skill) => {
      if (!acc[skill.category]) {
        acc[skill.category] = [];
      }
      acc[skill.category].push(skill);
      return acc;
    }, {});

    res.json({
      skills,
      skills_by_category: skillsByCategory,
      categories: Object.keys(skillsByCategory)
    });
  } catch (error) {
    console.error('Error fetching skills:', error);
    res.status(500).json({
      error: 'Failed to fetch skills',
      message: error.message
    });
  }
}

// Get skill categories
async function getSkillCategories(req, res) {
  try {
    const categoriesQuery = `
      SELECT
        category,
        COUNT(*) as skill_count,
        AVG(proficiency_level) as avg_proficiency
      FROM skills
      WHERE is_active = TRUE
      GROUP BY category
      ORDER BY category ASC
    `;

    const categories = await query(categoriesQuery);

    res.json({
      categories: categories.map(cat => ({
        name: cat.category,
        skill_count: parseInt(cat.skill_count),
        avg_proficiency: parseFloat(cat.avg_proficiency).toFixed(1)
      }))
    });
  } catch (error) {
    console.error('Error fetching skill categories:', error);
    res.status(500).json({
      error: 'Failed to fetch skill categories',
      message: error.message
    });
  }
}

module.exports = {
  getSkills,
  getSkillCategories
};