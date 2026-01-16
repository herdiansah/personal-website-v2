const bcrypt = require('bcryptjs');

/**
 * Generate a secure password hash
 * @param {string} password - The plain text password
 * @returns {Promise<string>} - The hashed password
 */
async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Verify a password against its hash
 * @param {string} password - The plain text password
 * @param {string} hash - The hashed password
 * @returns {Promise<boolean>} - True if password matches
 */
async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

/**
 * Generate a random session token
 * @returns {string} - Random session token
 */
function generateSessionToken() {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generate a random password
 * @param {number} length - Length of password (default 12)
 * @returns {string} - Random password
 */
function generateRandomPassword(length = 12) {
  const crypto = require('crypto');
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = crypto.randomBytes(1)[0] % charset.length;
    password += charset[randomIndex];
  }

  return password;
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateSessionToken,
  generateRandomPassword
};