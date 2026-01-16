const { query, findOne, insert, remove, update } = require('../config/database');
const { hashPassword, verifyPassword, generateSessionToken } = require('../utils/authUtils');

/**
 * User login
 */
async function login(req, res) {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user by username or email
    const user = await query(
      'SELECT * FROM users WHERE (username = ? OR email = ?) AND is_active = TRUE',
      [username, username]
    );

    if (user.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user[0].password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate session token
    const sessionToken = generateSessionToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Clean up expired sessions first (separate query)
    await query('DELETE FROM admin_sessions WHERE expires_at < NOW()');

    // Clean up old sessions for this user (separate query)
    await query('DELETE FROM admin_sessions WHERE user_id = ?', [user[0].id]);

    // Create new session using raw SQL to avoid any conflicts
    await query('INSERT INTO admin_sessions (user_id, session_token, expires_at) VALUES (?, ?, ?)', [
      user[0].id,
      sessionToken,
      expiresAt
    ]);

    // Update last login
    await update('users', { last_login: new Date() }, { id: user[0].id });

    // Return user data without password
    const userData = {
      id: user[0].id,
      username: user[0].username,
      email: user[0].email,
      full_name: user[0].full_name,
      role: user[0].role,
      last_login: user[0].last_login
    };

    res.json({
      message: 'Login successful',
      user: userData,
      session_token: sessionToken,
      expires_at: expiresAt
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * User logout
 */
async function logout(req, res) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (token) {
      // Remove session from database
      await query('DELETE FROM admin_sessions WHERE session_token = ?', [token]);
    }

    res.json({ message: 'Logout successful' });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Validate session token
 */
async function validateSession(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Find session in database
    const session = await query(
      `SELECT s.*, u.username, u.email, u.full_name, u.role, u.is_active
       FROM admin_sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.session_token = ? AND s.expires_at > NOW() AND u.is_active = TRUE`,
      [token]
    );

    if (session.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Add user data to request object
    req.user = {
      id: session[0].user_id,
      username: session[0].username,
      email: session[0].email,
      full_name: session[0].full_name,
      role: session[0].role,
      is_active: session[0].is_active
    };

    next();

  } catch (error) {
    console.error('Session validation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Check if user has admin role
 */
function requireAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Admin access required' });
  }
}

/**
 * Check if user has editor or admin role
 */
function requireEditor(req, res, next) {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'editor')) {
    next();
  } else {
    res.status(403).json({ error: 'Editor access required' });
  }
}

/**
 * Check if user has viewer, editor, or admin role (basic read access)
 */
function requireViewer(req, res, next) {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'editor' || req.user.role === 'viewer')) {
    next();
  } else {
    res.status(403).json({ error: 'Viewer access required' });
  }
}

/**
 * Get current user info
 */
async function getCurrentUser(req, res) {
  try {
    const user = await query(
      'SELECT id, username, email, full_name, role, last_login, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: user[0] });

  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Change password
 */
async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    // Get user with password
    const user = await query(
      'SELECT password_hash FROM users WHERE id = ?',
      [req.user.id]
    );

    if (user.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isValidPassword = await verifyPassword(currentPassword, user[0].password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);

    // Update password
    await update('users', { password_hash: newPasswordHash }, { id: req.user.id });

    // Invalidate all sessions for this user except current one
    const currentToken = req.headers.authorization?.replace('Bearer ', '');
    await query('DELETE FROM admin_sessions WHERE user_id = ? AND session_token != ?', [req.user.id, currentToken]);

    res.json({ message: 'Password changed successfully' });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Clean up expired sessions
 */
async function cleanupExpiredSessions(req, res) {
  try {
    // Force logout: Delete ALL sessions (both expired and active)
    const result = await query('DELETE FROM admin_sessions');
    res.json({
      message: 'Force logout completed - all sessions terminated',
      deleted_sessions: result.affectedRows
    });
  } catch (error) {
    console.error('Force logout sessions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  login,
  logout,
  validateSession,
  requireAdmin,
  requireEditor,
  requireViewer,
  getCurrentUser,
  changePassword,
  cleanupExpiredSessions
};