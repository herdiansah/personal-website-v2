const { query, findOne, insert, update } = require('../config/database');
const { body, validationResult } = require('express-validator');
const { sendContactEmail } = require('../utils/emailService');

// Validation rules for contact form
const contactValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Name must be between 2 and 255 characters'),

  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),

  body('subject')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Subject must be between 2 and 255 characters'),

  body('message')
    .trim()
    .isLength({ min: 10, max: 5000 })
    .withMessage('Message must be between 10 and 5000 characters')
];

// Submit contact form
async function submitContact(req, res) {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        message: 'Please check your input and try again',
        details: errors.array()
      });
    }

    const { name, email, subject, message } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('User-Agent') || '';

    // Check for duplicate messages within last hour
    const duplicateCheck = await query(`
      SELECT COUNT(*) as count
      FROM contact_messages
      WHERE email = ? AND message = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)
    `, [email, message]);

    if (duplicateCheck[0].count > 0) {
      return res.status(429).json({
        error: 'Duplicate message',
        message: 'You have already sent this message. Please wait before sending again.'
      });
    }

    // Insert contact message
    const messageId = await insert('contact_messages', {
      name,
      email,
      subject,
      message,
      ip_address: ipAddress,
      user_agent: userAgent
    });

    // Send email notification
    await sendContactEmail({ name, email, subject, message });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully! I\'ll get back to you soon.',
      message_id: messageId
    });

  } catch (error) {
    console.error('Error submitting contact form:', error);
    res.status(500).json({
      error: 'Failed to send message',
      message: 'An error occurred while sending your message. Please try again later.'
    });
  }
}

// Get contact messages (admin functionality)
async function getMessages(req, res) {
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
    const countQuery = `SELECT COUNT(*) as total FROM contact_messages WHERE ${whereClause}`;
    const countResult = await query(countQuery, queryParams);
    const total = countResult[0].total;

    // Get messages
    const messagesQuery = `
      SELECT id, name, email, subject, message, is_read, ip_address, created_at
      FROM contact_messages
      WHERE ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;

    const messages = await query(messagesQuery, [...queryParams, parseInt(limit), offset]);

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
    res.status(500).json({
      error: 'Failed to fetch messages',
      message: error.message
    });
  }
}

// Mark message as read
async function markAsRead(req, res) {
  try {
    const { messageId } = req.params;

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
}

// Get contact statistics
async function getContactStats(req, res) {
  try {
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
    console.error('Error fetching contact statistics:', error);
    res.status(500).json({
      error: 'Failed to fetch contact statistics',
      message: error.message
    });
  }
}

module.exports = {
  submitContact,
  getMessages,
  markAsRead,
  getContactStats,
  contactValidation
};