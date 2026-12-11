const { Client } = require('pg');
const config = require('./13-config-system/server.config');

const client = new Client({
  host: config.pg.host,
  port: config.pg.port,
  database: config.pg.database,
  user: config.pg.user,
  password: config.pg.password,
});

client.connect();

async function runMigration() {
  try {
    // Step 1: Drop NOT NULL constraint on phone_number
    await client.query('ALTER TABLE users ALTER COLUMN phone_number DROP NOT NULL');
    console.log('✓ ALTER TABLE users ALTER COLUMN phone_number DROP NOT NULL');

    // Step 2: Create normalized email unique index
    await client.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_normalized_active ON users (LOWER(BTRIM(email))) WHERE email IS NOT NULL AND deleted_at IS NULL'
    );
    console.log('✓ CREATE UNIQUE INDEX idx_users_email_normalized_active');

    // Step 3: Check for duplicate normalized emails
    const duplicateCheck = await client.query(
      `SELECT LOWER(BTRIM(email)), COUNT(*) as cnt FROM users WHERE email IS NOT NULL AND deleted_at IS NULL GROUP BY LOWER(BTRIM(email)) HAVING COUNT(*) > 1`
    );
    
    if (duplicateCheck.rows.length > 0) {
      console.error('✗ Duplicate normalized emails found - migration aborted:');
      duplicateCheck.rows.forEach(row => console.error(`  Email: ${row.lc_ltrim_rtrim}, Count: ${row.cnt}`));
      process.exit(1);
    } else {
      console.log('✓ No duplicate normalized emails found');
    }

    console.log('\n✅ Migration 036 executed successfully!');
  } catch (error) {
    console.error('✗ Migration 036 failed:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigration();