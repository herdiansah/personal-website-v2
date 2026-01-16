const { query, findOne, findMany, insert, update, remove, count } = require('../config/database');
const { updateFallbackData } = require('../utils/fallbackDataUpdater');

// Get all projects with filters
async function getProjects(req, res) {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      featured,
      search,
      sort = 'project_order',
      order = 'ASC'
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    let whereConditions = ['p.is_published = TRUE'];
    let queryParams = [];

    // Filter by category
    if (category) {
      whereConditions.push('c.slug = ?');
      queryParams.push(category);
    }

    // Filter featured projects
    if (featured === 'true') {
      whereConditions.push('p.is_featured = TRUE');
    }

    // Search functionality
    if (search) {
      whereConditions.push('(p.title LIKE ? OR p.description LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = whereConditions.join(' AND ');

    // Count total records
    const countQuery = `
      SELECT COUNT(DISTINCT p.id) as total
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE ${whereClause}
    `;
    const countResult = await query(countQuery, queryParams);
    const total = countResult[0].total;

    // Get projects with technologies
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
        GROUP_CONCAT(DISTINCT t.id ORDER BY t.name SEPARATOR ', ') as technology_ids,
        (SELECT COUNT(*) FROM project_analytics pa WHERE pa.project_id = p.id) as view_count
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN project_technologies pt ON p.id = pt.project_id
      LEFT JOIN technologies t ON pt.technology_id = t.id
      WHERE ${whereClause}
      GROUP BY p.id, p.title, p.slug, p.description, p.long_description,
               p.featured_image, p.github_url, p.live_url, p.project_order,
               p.is_featured, p.is_published, p.category_id, c.name,
               c.slug, c.color, p.created_at, p.updated_at
      ORDER BY ${sort} ${order}
      LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}
    `;

    const projects = await query(projectsQuery, queryParams);

    // Get images for each project
    const formattedProjects = await Promise.all(projects.map(async project => {
      // Get project images
      const imagesQuery = `
        SELECT id, image_url, alt_text, is_primary, display_order
        FROM project_images
        WHERE project_id = ?
        ORDER BY display_order ASC
      `;
      const images = await query(imagesQuery, [project.id]);

      return {
        ...project,
        technologies: project.technologies ? project.technologies.split(', ') : [],
        technology_ids: project.technology_ids ? project.technology_ids.split(',').map(id => parseInt(id)) : [],
        images: images.map(img => ({
          ...img,
          is_primary: Boolean(img.is_primary)
        }))
      };
    }));

    res.json({
      projects: formattedProjects,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(total / parseInt(limit)),
        total_records: total,
        records_per_page: parseInt(limit),
        has_next: offset + parseInt(limit) < total,
        has_prev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({
      error: 'Failed to fetch projects',
      message: error.message
    });
  }
}

// Get single project by slug or ID
async function getProject(req, res) {
  try {
    const { identifier } = req.params;
    const isNumeric = /^\d+$/.test(identifier);

    let whereClause;
    let queryParams;

    if (isNumeric) {
      whereClause = 'p.id = ? AND p.is_published = TRUE';
      queryParams = [parseInt(identifier)];
    } else {
      whereClause = 'p.slug = ? AND p.is_published = TRUE';
      queryParams = [identifier];
    }

    const projectQuery = `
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
        GROUP_CONCAT(DISTINCT t.id ORDER BY t.name SEPARATOR ', ') as technology_ids,
        (SELECT COUNT(*) FROM project_analytics pa WHERE pa.project_id = p.id) as view_count
      FROM projects p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN project_technologies pt ON p.id = pt.project_id
      LEFT JOIN technologies t ON pt.technology_id = t.id
      WHERE ${whereClause}
      GROUP BY p.id, p.title, p.slug, p.description, p.long_description,
               p.featured_image, p.github_url, p.live_url, p.project_order,
               p.is_featured, p.is_published, p.category_id, c.name,
               c.slug, c.color, p.created_at, p.updated_at
    `;

    const projects = await query(projectQuery, queryParams);

    if (projects.length === 0) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist or is not published'
      });
    }

    const project = projects[0];

    // Get project images
    const imagesQuery = `
      SELECT id, image_url, alt_text, is_primary, display_order
      FROM project_images
      WHERE project_id = ?
      ORDER BY display_order ASC
    `;
    const images = await query(imagesQuery, [project.id]);

    // Get related projects (same category, excluding current)
    const relatedQuery = `
      SELECT id, title, slug, description, featured_image, category_name
      FROM projects_with_technologies
      WHERE category_id = ? AND id != ? AND is_published = TRUE
      ORDER BY is_featured DESC, created_at DESC
      LIMIT 3
    `;
    const relatedProjects = await query(relatedQuery, [project.category_id, project.id]);

    // Format project data
    const formattedProject = {
      ...project,
      technologies: project.technologies ? project.technologies.split(', ') : [],
      technology_ids: project.technology_ids ? project.technology_ids.split(',').map(id => parseInt(id)) : [],
      images,
      related_projects: relatedProjects
    };

    res.json(formattedProject);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({
      error: 'Failed to fetch project',
      message: error.message
    });
  }
}

// Get project categories
async function getCategories(req, res) {
  try {
    const categoriesQuery = `
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.color,
        COUNT(p.id) as project_count
      FROM categories c
      LEFT JOIN projects p ON c.id = p.category_id AND p.is_published = TRUE
      GROUP BY c.id, c.name, c.slug, c.description, c.color
      ORDER BY c.name ASC
    `;

    const categories = await query(categoriesQuery);

    res.json({
      categories: categories.map(cat => ({
        ...cat,
        project_count: parseInt(cat.project_count)
      }))
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      error: 'Failed to fetch categories',
      message: error.message
    });
  }
}

// Get all technologies
async function getTechnologies(req, res) {
  try {
    const { category } = req.query;

    let whereClause = '1=1';
    let queryParams = [];

    if (category) {
      whereClause = 'category = ?';
      queryParams.push(category);
    }

    const technologiesQuery = `
      SELECT id, name, icon, category, proficiency_level
      FROM technologies
      WHERE ${whereClause}
      ORDER BY name ASC
    `;

    const technologies = await query(technologiesQuery, queryParams);

    res.json({ technologies });
  } catch (error) {
    console.error('Error fetching technologies:', error);
    res.status(500).json({
      error: 'Failed to fetch technologies',
      message: error.message
    });
  }
}

// Track project view
async function trackProjectView(req, res) {
  try {
    const { projectId } = req.params;
    const userAgent = req.get('User-Agent') || '';
    const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
    const referrer = req.get('Referrer') || '';

    // Validate project exists
    const project = await findOne('projects', { id: projectId, is_published: true });
    if (!project) {
      return res.status(404).json({
        error: 'Project not found',
        message: 'The requested project does not exist or is not published'
      });
    }

    // Insert analytics record
    await insert('project_analytics', {
      project_id: projectId,
      ip_address: ipAddress,
      user_agent: userAgent,
      referrer: referrer
    });

    res.json({
      success: true,
      message: 'Project view tracked successfully'
    });
  } catch (error) {
    console.error('Error tracking project view:', error);
    res.status(500).json({
      error: 'Failed to track project view',
      message: error.message
    });
  }
}

module.exports = {
  getProjects,
  getProject,
  getCategories,
  getTechnologies,
  trackProjectView
};