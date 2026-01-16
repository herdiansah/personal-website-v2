const express = require('express');
const router = express.Router();
const {
  submitContact,
  getMessages,
  markAsRead,
  getContactStats,
  contactValidation
} = require('../controllers/contactController');

// POST /api/contact - Submit contact form
router.post('/', contactValidation, submitContact);

// GET /api/contact/messages - Get all contact messages (admin)
router.get('/messages', getMessages);

// GET /api/contact/stats - Get contact statistics (admin)
router.get('/stats', getContactStats);

// PATCH /api/contact/messages/:messageId/read - Mark message as read (admin)
router.patch('/messages/:messageId/read', markAsRead);

module.exports = router;