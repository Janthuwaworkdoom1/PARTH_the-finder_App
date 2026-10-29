const db = require('../config/db');
async function check() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing in tracking-backend/.env.');
  const { rows } = await db.query('SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = $1 ORDER BY tablename', ['public']);
  console.table(rows);
}
check().catch(error => {
  if (error.code === 'ENETUNREACH') {
    console.error('Database network is unreachable. On an IPv4-only network use Supabase Connect > Session pooler, not the direct database URL.');
  } else if (['SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'].includes(error.code)) {
    console.error('Database TLS certificate could not be verified. Download the Supabase database CA and set DATABASE_SSL_CA_PATH; keep certificate verification enabled.');
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
}).finally(() => db.end());
