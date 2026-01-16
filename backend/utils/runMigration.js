const fs = require('fs').promises;
const path = require('path');
const { testConnection, query } = require('../config/database');

async function runSpecificMigration(migrationFile) {
  try {
    console.log('🔄 Starting specific database migration...');

    // Test database connection
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Cannot proceed with migration. Database connection failed.');
      process.exit(1);
    }

    // Read and execute migration file
    const migrationPath = path.join(__dirname, '../migrations', migrationFile);
    const migrationSQL = await fs.readFile(migrationPath, 'utf8');

    console.log(`📝 Executing migration: ${migrationFile}`);

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📝 Executing ${statements.length} SQL statements...`);

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      try {
        await query(statement);
        console.log(`✅ Statement ${i + 1}/${statements.length} executed successfully`);
      } catch (error) {
        // Check if it's just a "column already exists" error
        if (error.code === 'ER_DUP_FIELDNAME' || error.sqlMessage.includes('already exists')) {
          console.log(`ℹ️  Statement ${i + 1}/${statements.length}: Column already exists, skipping...`);
        } else {
          console.error(`❌ Error executing statement ${i + 1}:`, error.message);
          console.error('Statement:', statement.substring(0, 100) + '...');
          throw error;
        }
      }
    }

    console.log('🎉 Migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  const migrationFile = process.argv[2];
  if (!migrationFile) {
    console.error('❌ Please specify a migration file');
    console.log('Usage: node runMigration.js <migration-file>');
    process.exit(1);
  }
  runSpecificMigration(migrationFile);
}

module.exports = { runSpecificMigration };