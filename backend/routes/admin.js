const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { query, insert, update, remove } = require('../config/database');
const { updateFallbackData } = require('../utils/fallbackDataUpdater');
const { validateSession, requireEditor, requireAdmin, requireViewer } = require('../controllers/authController');
const { getMessages, markAsRead, getContactStats } = require('../controllers/contactController');

// Apply authentication middleware to all admin routes
router.use(validateSession);

// ==================== PROJECTS CRUD ====================

// GET /admin/projects - Get all projects for admin
router.get('/projects', requireViewer, async (req, res) => {
  try {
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
      GROUP BY p.id, p.title, p.slug, p.description, p.long_description,
               p.featured_image, p.github_url, p.live_url, p.project_order,
               p.is_featured, p.is_published, p.category_id, c.name,
               c.slug, c.color, p.created_at, p.updated_at
      ORDER BY p.project_order ASC, p.created_at DESC
    `;

    const projects = await query(projectsQuery);

    // Format projects data
    const formattedProjects = projects.map(project => ({
      ...project,
      technologies: project.technologies ? project.technologies.split(', ') : [],
      technology_ids: project.technology_ids ? project.technology_ids.split(',').map(id => parseInt(id)) : [],
      is_featured: Boolean(project.is_featured),
      is_published: Boolean(project.is_published)
    }));

    res.json({ projects: formattedProjects });
  } catch (error) {
    console.error('Error fetching admin projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// POST /admin/projects - Create new project
router.post('/projects', [
  body('title').notEmpty().withMessage('Title is required'),
  body('slug').notEmpty().withMessage('Slug is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('category_id').isInt({ min: 1 }).withMessage('Valid category ID is required')
], requireAdmin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      slug,
      description,
      long_description,
      featured_image,
      github_url,
      live_url,
      category_id,
      project_order = 0,
      is_featured = false,
      is_published = true,
      technologies = []
    } = req.body;

    // Check if slug already exists
    const existingProject = await query('SELECT id FROM projects WHERE slug = ?', [slug]);
    if (existingProject.length > 0) {
      return res.status(400).json({ error: 'Slug already exists' });
    }

    // Create project
    const result = await insert('projects', {
      title,
      slug,
      description,
      long_description,
      featured_image,
      github_url,
      live_url,
      project_order,
      is_featured,
      is_published,
      category_id
    });

    const projectId = result.insertId;

    // Add technologies if provided
    if (technologies.length > 0) {
      for (const techId of technologies) {
        await insert('project_technologies', {
          project_id: projectId,
          technology_id: techId
        });
      }
    }

    // Update fallback data
    await updateFallbackData();

    res.status(201).json({
      message: 'Project created successfully',
      project_id: projectId
    });

  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// PUT /admin/projects/:id - Update project
router.put('/projects/:id', [
  body('title').optional().notEmpty().withMessage('Title cannot be empty'),
  body('slug').optional().notEmpty().withMessage('Slug cannot be empty'),
  body('description').optional().notEmpty().withMessage('Description cannot be empty')
], requireEditor, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const projectId = parseInt(req.params.id);
    const {
      title,
      slug,
      description,
      long_description,
      featured_image,
      github_url,
      live_url,
      category_id,
      project_order,
      is_featured,
      is_published,
      technologies
    } = req.body;

    // Check if project exists
    const existingProject = await query('SELECT id FROM projects WHERE id = ?', [projectId]);
    if (existingProject.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if slug already exists (if slug is being changed)
    if (slug) {
      const slugCheck = await query('SELECT id FROM projects WHERE slug = ? AND id != ?', [slug, projectId]);
      if (slugCheck.length > 0) {
        return res.status(400).json({ error: 'Slug already exists' });
      }
    }

    // Update project
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (slug !== undefined) updateData.slug = slug;
    if (description !== undefined) updateData.description = description;
    if (long_description !== undefined) updateData.long_description = long_description;
    if (featured_image !== undefined) updateData.featured_image = featured_image;
    if (github_url !== undefined) updateData.github_url = github_url;
    if (live_url !== undefined) updateData.live_url = live_url;
    if (category_id !== undefined) updateData.category_id = category_id;
    if (project_order !== undefined) updateData.project_order = project_order;
    if (is_featured !== undefined) updateData.is_featured = is_featured;
    if (is_published !== undefined) updateData.is_published = is_published;

    await update('projects', updateData, { id: projectId });

    // Update technologies if provided
    if (technologies !== undefined) {
      // Remove existing technology associations
      await query('DELETE FROM project_technologies WHERE project_id = ?', [projectId]);

      // Add new technology associations
      if (technologies.length > 0) {
        for (const techId of technologies) {
          await insert('project_technologies', {
            project_id: projectId,
            technology_id: techId
          });
        }
      }
    }

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Project updated successfully' });

  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// DELETE /admin/projects/:id - Delete project
router.delete('/projects/:id', requireAdmin, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);

    // Check if project exists
    const existingProject = await query('SELECT id FROM projects WHERE id = ?', [projectId]);
    if (existingProject.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Delete project (cascade will handle related records)
    await remove('projects', { id: projectId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Project deleted successfully' });

  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// ==================== SKILLS CRUD ====================

// GET /admin/skills - Get all skills for admin
router.get('/skills', requireViewer, async (req, res) => {
  try {
    const skills = await query('SELECT * FROM skills ORDER BY display_order ASC, name ASC');

    const formattedSkills = skills.map(skill => ({
      ...skill,
      is_active: Boolean(skill.is_active)
    }));

    res.json({ skills: formattedSkills });
  } catch (error) {
    console.error('Error fetching admin skills:', error);
    res.status(500).json({ error: 'Failed to fetch skills' });
  }
});

// POST /admin/skills - Create new skill
router.post('/skills', [
  body('name').notEmpty().withMessage('Name is required')
], requireAdmin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      icon,
      category = 'technical',
      proficiency_level = 3,
      display_order = 0,
      is_active = true
    } = req.body;

    // Check if skill already exists
    const existingSkill = await query('SELECT id FROM skills WHERE name = ?', [name]);
    if (existingSkill.length > 0) {
      return res.status(400).json({ error: 'Skill already exists' });
    }

    // Create skill
    const result = await insert('skills', {
      name,
      icon,
      category,
      proficiency_level,
      display_order,
      is_active
    });

    // Update fallback data
    await updateFallbackData();

    res.status(201).json({
      message: 'Skill created successfully',
      skill_id: result.insertId
    });

  } catch (error) {
    console.error('Error creating skill:', error);
    res.status(500).json({ error: 'Failed to create skill' });
  }
});

// PUT /admin/skills/:id - Update skill
router.put('/skills/:id', [
  body('name').optional().notEmpty().withMessage('Name cannot be empty')
], requireEditor, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const skillId = parseInt(req.params.id);
    const {
      name,
      icon,
      category,
      proficiency_level,
      display_order,
      is_active
    } = req.body;

    // Check if skill exists
    const existingSkill = await query('SELECT id FROM skills WHERE id = ?', [skillId]);
    if (existingSkill.length === 0) {
      return res.status(404).json({ error: 'Skill not found' });
    }

    // Check if name already exists (if name is being changed)
    if (name) {
      const nameCheck = await query('SELECT id FROM skills WHERE name = ? AND id != ?', [name, skillId]);
      if (nameCheck.length > 0) {
        return res.status(400).json({ error: 'Skill already exists' });
      }
    }

    // Update skill
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (icon !== undefined) updateData.icon = icon;
    if (category !== undefined) updateData.category = category;
    if (proficiency_level !== undefined) updateData.proficiency_level = proficiency_level;
    if (display_order !== undefined) updateData.display_order = display_order;
    if (is_active !== undefined) updateData.is_active = is_active;

    await update('skills', updateData, { id: skillId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Skill updated successfully' });

  } catch (error) {
    console.error('Error updating skill:', error);
    res.status(500).json({ error: 'Failed to update skill' });
  }
});

// DELETE /admin/skills/:id - Delete skill
router.delete('/skills/:id', requireAdmin, async (req, res) => {
  try {
    const skillId = parseInt(req.params.id);

    // Check if skill exists
    const existingSkill = await query('SELECT id FROM skills WHERE id = ?', [skillId]);
    if (existingSkill.length === 0) {
      return res.status(404).json({ error: 'Skill not found' });
    }

    // Delete skill
    await remove('skills', { id: skillId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Skill deleted successfully' });

  } catch (error) {
    console.error('Error deleting skill:', error);
    res.status(500).json({ error: 'Failed to delete skill' });
  }
});

// ==================== CATEGORIES CRUD ====================

// GET /admin/categories - Get all categories for admin
router.get('/categories', requireViewer, async (req, res) => {
  try {
    const categories = await query(`
      SELECT
        c.*,
        COUNT(p.id) as project_count
      FROM categories c
      LEFT JOIN projects p ON c.id = p.category_id
      GROUP BY c.id, c.name, c.slug, c.description, c.color, c.created_at, c.updated_at
      ORDER BY c.name ASC
    `);

    res.json({ categories });
  } catch (error) {
    console.error('Error fetching admin categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// POST /admin/categories - Create new category
router.post('/categories', [
  body('name').notEmpty().withMessage('Name is required'),
  body('slug').notEmpty().withMessage('Slug is required')
], requireAdmin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      slug,
      description,
      color = '#00ffff'
    } = req.body;

    // Check if category already exists
    const existingCategory = await query('SELECT id FROM categories WHERE name = ? OR slug = ?', [name, slug]);
    if (existingCategory.length > 0) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    // Create category
    const result = await insert('categories', {
      name,
      slug,
      description,
      color
    });

    // Update fallback data
    await updateFallbackData();

    res.status(201).json({
      message: 'Category created successfully',
      category_id: result.insertId
    });

  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// PUT /admin/categories/:id - Update category
router.put('/categories/:id', [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('slug').optional().notEmpty().withMessage('Slug cannot be empty')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const categoryId = parseInt(req.params.id);
    const {
      name,
      slug,
      description,
      color
    } = req.body;

    // Check if category exists
    const existingCategory = await query('SELECT id FROM categories WHERE id = ?', [categoryId]);
    if (existingCategory.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Check if name already exists (if name is being changed)
    if (name) {
      const nameCheck = await query('SELECT id FROM categories WHERE name = ? AND id != ?', [name, categoryId]);
      if (nameCheck.length > 0) {
        return res.status(400).json({ error: 'Category with this name already exists' });
      }
    }

    // Check if slug already exists (if slug is being changed)
    if (slug) {
      const slugCheck = await query('SELECT id FROM categories WHERE slug = ? AND id != ?', [slug, categoryId]);
      if (slugCheck.length > 0) {
        return res.status(400).json({ error: 'Category with this slug already exists' });
      }
    }

    // Update category
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (slug !== undefined) updateData.slug = slug;
    if (description !== undefined) updateData.description = description;
    if (color !== undefined) updateData.color = color;

    await update('categories', updateData, { id: categoryId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Category updated successfully' });

  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// DELETE /admin/categories/:id - Delete category
router.delete('/categories/:id', requireAdmin, async (req, res) => {
  try {
    const categoryId = parseInt(req.params.id);

    // Check if category exists
    const existingCategory = await query('SELECT id FROM categories WHERE id = ?', [categoryId]);
    if (existingCategory.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Check if category has projects
    const projectsCount = await query('SELECT COUNT(*) as count FROM projects WHERE category_id = ?', [categoryId]);
    if (projectsCount[0].count > 0) {
      return res.status(400).json({ error: 'Cannot delete category with associated projects' });
    }

    // Delete category
    await remove('categories', { id: categoryId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Category deleted successfully' });

  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

// ==================== TECHNOLOGIES ====================

// GET /admin/technologies - Get all technologies
router.get('/technologies', requireViewer, async (req, res) => {
  try {
    const technologies = await query('SELECT * FROM technologies ORDER BY name ASC');
    res.json({ technologies });
  } catch (error) {
    console.error('Error fetching technologies:', error);
    res.status(500).json({ error: 'Failed to fetch technologies' });
  }
});

// POST /admin/technologies - Create new technology
router.post('/technologies', [
  body('name').notEmpty().withMessage('Name is required')
], requireAdmin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      icon,
      category = 'technology',
      proficiency_level = 3
    } = req.body;

    // Check if technology already exists
    const existingTech = await query('SELECT id FROM technologies WHERE name = ?', [name]);
    if (existingTech.length > 0) {
      return res.status(400).json({ error: 'Technology already exists' });
    }

    // Create technology
    const result = await insert('technologies', {
      name,
      icon,
      category,
      proficiency_level
    });

    // Update fallback data
    await updateFallbackData();

    res.status(201).json({
      message: 'Technology created successfully',
      technology_id: result.insertId
    });

  } catch (error) {
    console.error('Error creating technology:', error);
    res.status(500).json({ error: 'Failed to create technology' });
  }
});

// PUT /admin/technologies/:id - Update technology
router.put('/technologies/:id', [
  body('name').optional().notEmpty().withMessage('Name cannot be empty')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const techId = parseInt(req.params.id);
    const {
      name,
      icon,
      category,
      proficiency_level
    } = req.body;

    // Check if technology exists
    const existingTech = await query('SELECT id FROM technologies WHERE id = ?', [techId]);
    if (existingTech.length === 0) {
      return res.status(404).json({ error: 'Technology not found' });
    }

    // Check if name already exists (if name is being changed)
    if (name) {
      const nameCheck = await query('SELECT id FROM technologies WHERE name = ? AND id != ?', [name, techId]);
      if (nameCheck.length > 0) {
        return res.status(400).json({ error: 'Technology already exists' });
      }
    }

    // Update technology
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (icon !== undefined) updateData.icon = icon;
    if (category !== undefined) updateData.category = category;
    if (proficiency_level !== undefined) updateData.proficiency_level = proficiency_level;

    await update('technologies', updateData, { id: techId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Technology updated successfully' });

  } catch (error) {
    console.error('Error updating technology:', error);
    res.status(500).json({ error: 'Failed to update technology' });
  }
});

// GET /admin/technologies/:id/usage - Get technology usage in projects
router.get('/technologies/:id/usage', requireViewer, async (req, res) => {
  try {
    const techId = parseInt(req.params.id);

    // Check if technology exists
    const existingTech = await query('SELECT id, name FROM technologies WHERE id = ?', [techId]);
    if (existingTech.length === 0) {
      return res.status(404).json({ error: 'Technology not found' });
    }

    // Get projects using this technology
    const projectsUsingTech = await query(`
      SELECT p.id, p.title, p.slug
      FROM projects p
      INNER JOIN project_technologies pt ON p.id = pt.project_id
      WHERE pt.technology_id = ?
      ORDER BY p.title ASC
    `, [techId]);

    res.json({
      technology: existingTech[0],
      projects: projectsUsingTech,
      usage_count: projectsUsingTech.length
    });

  } catch (error) {
    console.error('Error fetching technology usage:', error);
    res.status(500).json({ error: 'Failed to fetch technology usage' });
  }
});

// DELETE /admin/technologies/:id - Delete technology
router.delete('/technologies/:id', requireAdmin, async (req, res) => {
  try {
    const techId = parseInt(req.params.id);

    // Check if technology exists
    const existingTech = await query('SELECT id FROM technologies WHERE id = ?', [techId]);
    if (existingTech.length === 0) {
      return res.status(404).json({ error: 'Technology not found' });
    }

    // Check if technology is used by any projects and get project details
    const projectsUsingTech = await query(`
      SELECT p.id, p.title
      FROM projects p
      INNER JOIN project_technologies pt ON p.id = pt.project_id
      WHERE pt.technology_id = ?
    `, [techId]);

    if (projectsUsingTech.length > 0) {
      const projectTitles = projectsUsingTech.map(p => p.title).join(', ');
      return res.status(400).json({
        error: 'Cannot delete technology that is used by projects',
        details: `This technology is used in ${projectsUsingTech.length} project(s): ${projectTitles}`,
        projects: projectsUsingTech
      });
    }

    // Delete technology
    await remove('technologies', { id: techId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Technology deleted successfully' });

  } catch (error) {
    console.error('Error deleting technology:', error);
    res.status(500).json({ error: 'Failed to delete technology' });
  }
});

// ==================== SETTINGS ====================

// GET /admin/settings - Get all site settings
router.get('/settings', requireViewer, async (req, res) => {
  try {
    const settings = await query('SELECT * FROM site_settings ORDER BY setting_key');

    res.json({ settings: settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /admin/settings - Update site settings
router.put('/settings', requireAdmin, async (req, res) => {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ error: 'Settings object is required' });
    }

    // Update each setting
    for (const [key, value] of Object.entries(settings)) {
      if (value !== undefined && value !== null) {
        // Check if setting exists
        const existing = await query('SELECT id FROM site_settings WHERE setting_key = ?', [key]);

        if (existing.length > 0) {
          // Update existing setting
          await update('site_settings',
            { setting_value: value, updated_at: new Date() },
            { setting_key: key }
          );
        } else {
          // Insert new setting
          await insert('site_settings', {
            setting_key: key,
            setting_value: value,
            setting_type: 'text',
            description: `Setting for ${key.replace('_', ' ')}`
          });
        }
      }
    }

    res.json({ message: 'Settings updated successfully' });

  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// POST /admin/settings - Create new setting
router.post('/settings', [
  body('key').notEmpty().withMessage('Setting key is required'),
  body('value').notEmpty().withMessage('Setting value is required')
], requireAdmin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { key, value, type = 'text', description, is_public = true } = req.body;

    // Check if setting already exists
    const existing = await query('SELECT id FROM site_settings WHERE setting_key = ?', [key]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Setting with this key already exists' });
    }

    // Create new setting
    const result = await insert('site_settings', {
      setting_key: key,
      setting_value: value,
      setting_type: type,
      description,
      is_public
    });

    res.status(201).json({
      message: 'Setting created successfully',
      setting_id: result.insertId
    });

  } catch (error) {
    console.error('Error creating setting:', error);
    res.status(500).json({ error: 'Failed to create setting' });
  }
});

// DELETE /admin/settings/:key - Delete setting
router.delete('/settings/:key', requireAdmin, async (req, res) => {
  try {
    const key = req.params.key;

    // Check if setting exists
    const existing = await query('SELECT id FROM site_settings WHERE setting_key = ?', [key]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Setting not found' });
    }

    // Delete setting
    await remove('site_settings', { setting_key: key });

    res.json({ message: 'Setting deleted successfully' });

  } catch (error) {
    console.error('Error deleting setting:', error);
    res.status(500).json({ error: 'Failed to delete setting' });
  }
});

// ==================== CONTACT MESSAGES ====================

// GET /admin/contact/messages - Get all contact messages
router.get('/contact/messages', requireEditor, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      is_read,
      search
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    let whereConditions = ['1=1'];
    let queryParams = [];

    // Filter by read status
    if (is_read !== undefined) {
      whereConditions.push('is_read = ?');
      queryParams.push(is_read === 'true');
    }

    // Search functionality
    if (search) {
      whereConditions.push('(name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = whereConditions.join(' AND ');

    // Count total messages
    const { query } = require('../config/database');
    const countQuery = `SELECT COUNT(*) as total FROM contact_messages WHERE ${whereClause}`;
    const countResult = await query(countQuery, queryParams);
    const total = countResult[0].total;

    // Get messages
    const limitInt = parseInt(limit);
    const offsetInt = parseInt(offset);
    const messagesQuery = `
      SELECT id, name, email, subject, message, is_read, ip_address, created_at
      FROM contact_messages
      WHERE ${whereClause}
      ORDER BY created_at DESC
      LIMIT ${limitInt} OFFSET ${offsetInt}
    `;

    const messages = await query(messagesQuery, queryParams);

    res.json({
      messages,
      pagination: {
        current_page: parseInt(page),
        total_pages: Math.ceil(total / parseInt(limit)),
        total_records: total,
        records_per_page: parseInt(limit),
        has_next: offset + parseInt(limit) < total,
        has_prev: parseInt(page) > 1
      },
      unread_count: await query('SELECT COUNT(*) as count FROM contact_messages WHERE is_read = FALSE').then(r => r[0].count)
    });
  } catch (error) {
    console.error('Error fetching contact messages:', error);
    res.status(500).json({ error: 'Failed to fetch contact messages' });
  }
});

// GET /admin/contact/stats - Get contact statistics
router.get('/contact/stats', requireEditor, async (req, res) => {
  try {
    const { query } = require('../config/database');
    const stats = await query(`
      SELECT
        COUNT(*) as total_messages,
        COUNT(CASE WHEN is_read = FALSE THEN 1 END) as unread_messages,
        COUNT(CASE WHEN created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR) THEN 1 END) as last_24h,
        COUNT(CASE WHEN created_at > DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as last_7d,
        COUNT(CASE WHEN created_at > DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as last_30d
      FROM contact_messages
    `);

    const monthlyStats = await query(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as message_count
      FROM contact_messages
      WHERE created_at > DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month DESC
    `);

    res.json({
      stats: stats[0],
      monthly_stats: monthlyStats
    });
  } catch (error) {
    console.error('Error fetching contact stats:', error);
    res.status(500).json({ error: 'Failed to fetch contact statistics' });
  }
});

// PATCH /admin/contact/messages/:messageId/read - Mark message as read
router.patch('/contact/messages/:messageId/read', requireEditor, async (req, res) => {
  try {
    const { messageId } = req.params;

    const { update } = require('../config/database');
    const result = await update('contact_messages', { is_read: true }, { id: messageId });

    if (result === 0) {
      return res.status(404).json({
        error: 'Message not found',
        message: 'The requested message does not exist'
      });
    }

    res.json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({
      error: 'Failed to mark message as read',
      message: error.message
    });
  }
});

// ==================== PROJECT IMAGES CRUD ====================

// GET /admin/projects/:id/images - Get all images for a project
router.get('/projects/:id/images', requireViewer, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);

    // Check if project exists
    const project = await query('SELECT id, title FROM projects WHERE id = ?', [projectId]);
    if (project.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get project images
    const imagesQuery = `
      SELECT id, image_url, alt_text, is_primary, display_order, created_at
      FROM project_images
      WHERE project_id = ?
      ORDER BY display_order ASC, created_at ASC
    `;
    const images = await query(imagesQuery, [projectId]);

    res.json({
      project: project[0],
      images: images.map(img => ({
        ...img,
        is_primary: Boolean(img.is_primary)
      }))
    });
  } catch (error) {
    console.error('Error fetching project images:', error);
    res.status(500).json({ error: 'Failed to fetch project images' });
  }
});

// POST /admin/projects/:id/images - Add new image to project
router.post('/projects/:id/images', requireEditor, [
  body('image_url').notEmpty().withMessage('Image URL is required'),
  body('alt_text').optional().isLength({ max: 255 }).withMessage('Alt text must be less than 255 characters'),
  body('is_primary').optional().isBoolean().withMessage('is_primary must be boolean'),
  body('display_order').optional().isInt({ min: 0 }).withMessage('Display order must be a non-negative integer')
], async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    // Check if project exists
    const project = await query('SELECT id FROM projects WHERE id = ?', [projectId]);
    if (project.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check current image count (max 4)
    const imageCount = await query('SELECT COUNT(*) as count FROM project_images WHERE project_id = ?', [projectId]);
    if (imageCount[0].count >= 4) {
      return res.status(400).json({ error: 'Maximum 4 images allowed per project' });
    }

    const { image_url, alt_text, is_primary = false, display_order = 0 } = req.body;

    // If setting as primary, unset other primary images
    if (is_primary) {
      await query('UPDATE project_images SET is_primary = 0 WHERE project_id = ?', [projectId]);
    }

    // Insert new image
    const insertData = {
      project_id: projectId,
      image_url,
      alt_text: alt_text || null,
      is_primary: is_primary ? 1 : 0,
      display_order: display_order || 0
    };

    const result = await insert('project_images', insertData);

    // Update fallback data
    await updateFallbackData();

    res.status(201).json({
      message: 'Image added successfully',
      image_id: result.insertId,
      image: {
        id: result.insertId,
        project_id: projectId,
        image_url,
        alt_text,
        is_primary: Boolean(is_primary),
        display_order,
        created_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error adding project image:', error);
    res.status(500).json({ error: 'Failed to add project image' });
  }
});

// PUT /admin/projects/:id/images/:imageId - Update project image
router.put('/projects/:id/images/:imageId', requireEditor, [
  body('image_url').optional().notEmpty().withMessage('Image URL cannot be empty'),
  body('alt_text').optional().isLength({ max: 255 }).withMessage('Alt text must be less than 255 characters'),
  body('is_primary').optional().isBoolean().withMessage('is_primary must be boolean'),
  body('display_order').optional().isInt({ min: 0 }).withMessage('Display order must be a non-negative integer')
], async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const imageId = parseInt(req.params.imageId);
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    // Check if image exists and belongs to project
    const existingImage = await query(
      'SELECT id FROM project_images WHERE id = ? AND project_id = ?',
      [imageId, projectId]
    );

    if (existingImage.length === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    const { image_url, alt_text, is_primary, display_order } = req.body;
    const updateData = {};

    if (image_url !== undefined) updateData.image_url = image_url;
    if (alt_text !== undefined) updateData.alt_text = alt_text;
    if (is_primary !== undefined) {
      updateData.is_primary = is_primary ? 1 : 0;
      // If setting as primary, unset other primary images
      if (is_primary) {
        await query('UPDATE project_images SET is_primary = 0 WHERE project_id = ? AND id != ?', [projectId, imageId]);
      }
    }
    if (display_order !== undefined) updateData.display_order = display_order;

    await update('project_images', updateData, { id: imageId });

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Image updated successfully' });
  } catch (error) {
    console.error('Error updating project image:', error);
    res.status(500).json({ error: 'Failed to update project image' });
  }
});

// DELETE /admin/projects/:id/images/:imageId - Delete project image
router.delete('/projects/:id/images/:imageId', requireEditor, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const imageId = parseInt(req.params.imageId);

    // Check if image exists and belongs to project
    const existingImage = await query(
      'SELECT id, is_primary FROM project_images WHERE id = ? AND project_id = ?',
      [imageId, projectId]
    );

    if (existingImage.length === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    // Delete image
    await remove('project_images', { id: imageId });

    // If deleted image was primary, set first remaining image as primary
    if (existingImage[0].is_primary) {
      const remainingImages = await query(
        'SELECT id FROM project_images WHERE project_id = ? ORDER BY display_order ASC LIMIT 1',
        [projectId]
      );

      if (remainingImages.length > 0) {
        await query('UPDATE project_images SET is_primary = 1 WHERE id = ?', [remainingImages[0].id]);
      }
    }

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting project image:', error);
    res.status(500).json({ error: 'Failed to delete project image' });
  }
});

// POST /admin/projects/:id/images/reorder - Reorder project images
router.post('/projects/:id/images/reorder', requireEditor, [
  body('image_orders').isArray().withMessage('Image orders must be an array'),
  body('image_orders.*.id').isInt().withMessage('Each image ID must be an integer'),
  body('image_orders.*.display_order').isInt({ min: 0 }).withMessage('Display order must be a non-negative integer')
], async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { image_orders } = req.body;
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    // Verify all images belong to this project
    const imageIds = image_orders.map(item => item.id);
    const existingImages = await query(
      'SELECT id FROM project_images WHERE project_id = ? AND id IN (?)',
      [projectId, imageIds]
    );

    if (existingImages.length !== imageIds.length) {
      return res.status(400).json({ error: 'One or more images do not belong to this project' });
    }

    // Update display orders
    for (const { id, display_order } of image_orders) {
      await update('project_images', { display_order }, { id });
    }

    // Update fallback data
    await updateFallbackData();

    res.json({ message: 'Images reordered successfully' });
  } catch (error) {
    console.error('Error reordering project images:', error);
    res.status(500).json({ error: 'Failed to reorder project images' });
  }
});

// ==================== USER PROFILE ENDPOINTS ====================

// GET /admin/profile - Get current user profile
router.get('/profile', requireViewer, async (req, res) => {
  try {
    const user = req.user; // From auth middleware

    // Return user profile information
    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        last_login: user.last_login,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// PUT /admin/profile - Update user profile
router.put('/profile', [
  body('full_name').optional().notEmpty().withMessage('Full name cannot be empty'),
  body('email').optional().isEmail().withMessage('Please enter a valid email address')
], requireViewer, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const user = req.user;
    const { full_name, email } = req.body;

    const updateData = {};
    if (full_name !== undefined) updateData.full_name = full_name;
    if (email !== undefined) updateData.email = email;

    // Check if email is being changed to one that already exists
    if (email && email !== user.email) {
      const existingUser = await query('SELECT id FROM users WHERE email = ? AND id != ?', [email, user.id]);
      if (existingUser.length > 0) {
        return res.status(400).json({ error: 'Email address already in use' });
      }
    }

    // Update user in database
    await update('users', updateData, { id: user.id });

    // Get updated user data
    const updatedUser = await query(
      'SELECT id, username, email, full_name, role, last_login, created_at, updated_at FROM users WHERE id = ?',
      [user.id]
    );

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser[0]
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// POST /admin/change-password - Change user password
router.post('/change-password', [
  body('current_password').notEmpty().withMessage('Current password is required'),
  body('new_password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),
  body('confirm_password').custom((value, { req }) => {
    if (value !== req.body.new_password) {
      throw new Error('Passwords do not match');
    }
    return true;
  })
], requireViewer, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const user = req.user;
    const { current_password, new_password } = req.body;

    // Get user password hash from database
    const { query } = require('../config/database');
    const { verifyPassword } = require('../utils/authUtils');
    const userRecord = await query('SELECT password_hash FROM users WHERE id = ?', [user.id]);

    if (userRecord.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password using the same function as login
    const isCurrentPasswordValid = await verifyPassword(current_password, userRecord[0].password_hash);

    if (!isCurrentPasswordValid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    // Hash new password using the same function as registration
    const { hashPassword } = require('../utils/authUtils');
    const hashedNewPassword = await hashPassword(new_password);

    // Update password in database
    await update('users', {
      password_hash: hashedNewPassword,
      updated_at: new Date()
    }, { id: user.id });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

module.exports = router;