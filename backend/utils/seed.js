const fs = require('fs').promises;
const path = require('path');
const { testConnection, query } = require('../config/database');

async function runSeed() {
  try {
    console.log('🌱 Starting database seeding...');

    // Test database connection
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Cannot proceed with seeding. Database connection failed.');
      process.exit(1);
    }

    // Read and execute sample data
    const seedPath = path.join(__dirname, '../database/sample_data.sql');
    const seedSQL = await fs.readFile(seedPath, 'utf8');

    // Split SQL into individual statements
    const statements = seedSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📝 Executing ${statements.length} insert statements...`);

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      try {
        await query(statement);
        console.log(`✅ Statement ${i + 1}/${statements.length} executed successfully`);
      } catch (error) {
        console.error(`❌ Error executing statement ${i + 1}:`, error.message);
        console.error('Statement:', statement.substring(0, 100) + '...');
      }
    }

    console.log('🎉 Database seeding completed successfully!');
    console.log('📊 Sample data has been inserted into the database.');

  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  runSeed();
}

module.exports = { runSeed };