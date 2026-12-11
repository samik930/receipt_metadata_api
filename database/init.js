const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { Pool } = require('pg');

dotenv.config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('Error: DATABASE_URL environment variable is required.');
  process.exit(1);
}

const needsSsl =
  connectionString.includes('sslmode=require') ||
  connectionString.includes('neon.tech') ||
  process.env.NODE_ENV === 'production';

const pool = new Pool({
  connectionString,
  ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});

const runSqlFile = async (filename) => {
  const filePath = path.join(__dirname, filename);
  const sql = fs.readFileSync(filePath, 'utf8');
  await pool.query(sql);
  console.log(`Executed ${filename} successfully.`);
};

const main = async () => {
  const mode = process.argv[2] || 'all';
  try {
    if (mode === 'schema' || mode === 'all') {
      await runSqlFile('schema.sql');
    }
    if (mode === 'seed' || mode === 'all') {
      await runSqlFile('seed.sql');
    }
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

main();

