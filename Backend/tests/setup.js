const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();
process.env.NODE_ENV = 'test';

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_automated_suite_12345';
}

jest.setTimeout(30000);

const { pool, query } = require('../src/config/db');

const initTestSchema = async () => {
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await query(schemaSql);
};

const clearTestDatabase = async () => {
  await query('DELETE FROM receipts');
  await query('DELETE FROM users');
};

const clearReceiptsTable = async () => {
  await query('DELETE FROM receipts');
};

const closeTestDatabase = async () => {
  await pool.end();
};

module.exports = {
  initTestSchema,
  clearTestDatabase,
  clearReceiptsTable,
  closeTestDatabase,
};

