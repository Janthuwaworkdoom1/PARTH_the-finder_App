const fs = require('fs');
const path = require('path');
const db = require('../config/db');

async function migrate() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in tracking-backend/.env first.');
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(746281)');
    const names = ['users', 'vehicles', 'vehicle_status', 'gps_logs', 'alerts', 'user_settings'];
    const { rows } = await client.query('SELECT tablename FROM pg_tables WHERE schemaname = $1 AND tablename = ANY($2::text[])', ['public', names]);
    const existing = process.argv.includes('--existing');
    if (existing && rows.length !== names.length) throw new Error('All six application tables must exist before applying the existing-schema patch.');
    if (!existing && rows.length) throw new Error('Application tables already exist. Inspect the schema and use db:patch for the additive existing-schema migration.');
    const file = existing ? '002_existing_supabase.sql' : '001_initial.sql';
    await client.query(fs.readFileSync(path.join(__dirname, '../migrations', file), 'utf8'));
    await client.query('COMMIT');
    console.log('PARTH schema migration completed with RLS enabled.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
migrate().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.end());
