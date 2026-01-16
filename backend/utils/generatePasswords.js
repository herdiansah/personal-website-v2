const { hashPassword } = require('./authUtils');

async function generatePasswordHashes() {
  const passwords = {
    admin: 'admin123',
    editor: 'editor123',
    viewer: 'viewer123'
  };

  console.log('Generating password hashes...\n');

  for (const [user, password] of Object.entries(passwords)) {
    try {
      const hash = await hashPassword(password);
      console.log(`${user}: '${hash}'`);
    } catch (error) {
      console.error(`Error generating hash for ${user}:`, error);
    }
  }
}

// Run if this file is executed directly
if (require.main === module) {
  generatePasswordHashes();
}

module.exports = { generatePasswordHashes };