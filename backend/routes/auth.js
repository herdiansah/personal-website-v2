const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
  login,
  logout,
  validateSession,
  requireAdmin,
  requireEditor,
  getCurrentUser,
  changePassword,
  cleanupExpiredSessions
} = require('../controllers/authController');

// POST /api/auth/login - User login
router.post('/login', [
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required')
], (req, res) => {
  // Validate input
  const errors = require('express-validator').validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  login(req, res);
});

// POST /api/auth/logout - User logout
router.post('/logout', logout);

// GET /api/auth/me - Get current user info
router.get('/me', validateSession, getCurrentUser);

// POST /api/auth/change-password - Change password
router.post('/change-password', [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], validateSession, (req, res) => {
  // Validate input
  const errors = require('express-validator').validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  changePassword(req, res);
});

// POST /api/auth/cleanup - Clean up expired sessions (admin only)
router.post('/cleanup', validateSession, requireAdmin, cleanupExpiredSessions);

module.exports = router;