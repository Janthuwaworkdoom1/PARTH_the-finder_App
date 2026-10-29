require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Pool, types } = require('pg');
// Coordinates and telemetry use PostgreSQL numeric columns in existing projects.
// React Native maps require JSON numbers, rather than pg's default numeric strings.
types.setTypeParser(types.builtins.NUMERIC, Number);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // SSL verification stays enabled. Download the database CA from Supabase
  // and set DATABASE_SSL_CA_PATH if your connection requires that CA.
  ssl: process.env.DATABASE_SSL_CA_PATH
    ? { ca: require('fs').readFileSync(process.env.DATABASE_SSL_CA_PATH, 'utf8'), rejectUnauthorized: true }
    : { rejectUnauthorized: true },
  max: 10,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
});
pool.on('error', (error) => console.error('PostgreSQL pool error:', error.message));
module.exports = pool;
