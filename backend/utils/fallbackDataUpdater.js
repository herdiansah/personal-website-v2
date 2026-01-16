const fs = require('fs').promises;
const path = require('path');
const { query } = require('../config/database');

/**
 * Updates the fallback JSON file with current data from the database
 * This ensures the frontend always has access to recent data even if the backend is down
 */
async function updateFallbackData() {
  try {
    console.log('🔄 Updating fallback data...');

    // Fetch current projects
    const projectsQuery = `
      SELECT
        p.id,
        p.title,
        p.slug,
        p.description,
        p.long_description,
        p.featured_image,
        p.github_url,
        p.live_url,
        p.project_order,
        p.is_featured,
        p.is_published,
        p.category_id,
        c.name as category_name,
        c.slug as category_slug,
        c.color as category_color,
        p.created_at,
        p.updated_at,
        GROUP_CONCAT(DISTINCT t.name ORDER BY t.name SEPARATOR ', ') as technologies,
        (SELECT COUNT(*) FROM project_analytics pa WHERE pa.project_id = p.id) as view_count
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN project_technologies pt ON p.id = pt.project_id
      LEFT JOIN technologies t ON pt.technology_id = t.id
      WHERE p.is_published = TRUE
      GROUP BY p.id, p.title, p.slug, p.description, p.long_description,
               p.featured_image, p.github_url, p.live_url, p.project_order,
               p.is_featured, p.is_published, p.category_id, c.name,
               c.slug, c.color, p.created_at, p.updated_at
      ORDER BY p.project_order ASC
    `;

    const projects = await query(projectsQuery);

    // Format projects data
    const formattedProjects = projects.map(project => ({
      id: project.id,
      title: project.title,
      slug: project.slug,
      description: project.description,
      long_description: project.long_description,
      featured_image: project.featured_image,
      github_url: project.github_url,
      live_url: project.live_url,
      project_order: project.project_order,
      is_featured: Boolean(project.is_featured),
      is_published: Boolean(project.is_published),
      category_id: project.category_id,
      category_name: project.category_name,
      category_slug: project.category_slug,
      category_color: project.category_color,
      technologies: project.technologies ? project.technologies.split(', ') : [],
      view_count: project.view_count || 0
    }));

    // Fetch skills
    const skillsQuery = `
      SELECT id, name, icon, proficiency_level, category, display_order
      FROM skills
      WHERE is_active = TRUE
      ORDER BY display_order ASC, name ASC
    `;
    const skills = await query(skillsQuery);

    // Fetch categories
    const categoriesQuery = `
      SELECT id, name, slug, description, color
      FROM categories
      ORDER BY name ASC
    `;
    const categories = await query(categoriesQuery);

    // Create fallback data object
    const fallbackData = {
      projects: formattedProjects,
      skills: skills,
      categories: categories,
      last_updated: new Date().toISOString()
    };

    // Write to JSON file
    //const fallbackPath = '../../../../home/appflash/herdiansah.com/public/fallback-data.json');
    const fallbackPath = '../public/fallback-data.json';
    await fs.writeFile(fallbackPath, JSON.stringify(fallbackData, null, 2));

    console.log('✅ Fallback data updated successfully');
    return true;

  } catch (error) {
    console.error('❌ Error updating fallback data:', error);
    return false;
  }
}

module.exports = { updateFallbackData };