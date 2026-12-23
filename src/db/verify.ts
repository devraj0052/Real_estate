import 'dotenv/config';
import { pool } from './index.ts';
import { ensureDatabaseSeeded } from './seed.ts';

const EXPECTED_TABLES = [
  'users',
  'property_types',
  'states',
  'cities',
  'properties',
  'agents',
  'inquiries',
  'saved_properties',
  'audit_logs',
  'consultations',
] as const;

async function main() {
  const shouldSeed = process.argv.includes('--seed');

  try {
    const info = await pool.query<{
      version: string;
      database: string;
      db_user: string;
    }>('SELECT version() AS version, current_database() AS database, current_user AS db_user');

    const row = info.rows[0];
    console.log('Connected to PostgreSQL successfully.');
    console.log(`Database : ${row.database}`);
    console.log(`User     : ${row.db_user}`);
    console.log(`Version  : ${row.version.split(',')[0]}`);

    const tablesRes = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
    );
    const existingTables = new Set(tablesRes.rows.map((r) => r.table_name));
    const missingTables = EXPECTED_TABLES.filter((name) => !existingTables.has(name));

    if (missingTables.length > 0) {
      console.error(`Missing tables (${missingTables.length}): ${missingTables.join(', ')}`);
      console.error('Run "npm run db:push" or "npm run db:migrate" to create all required tables.');
      process.exitCode = 1;
      return;
    }

    if (shouldSeed) {
      console.log('Seeding NESTIVA reference and sample data (idempotent)...');
      await ensureDatabaseSeeded();
      console.log('Seed completed.');
    }

    console.log('\nTable verification:');
    for (const table of EXPECTED_TABLES) {
      const countRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM "public"."${table}"`,
      );
      console.log(`  - ${table.padEnd(18)} ${countRes.rows[0]?.total ?? '0'} rows`);
    }

    console.log('\nAll 10 NESTIVA tables are present and accessible.');
  } catch (error) {
    console.error('PostgreSQL verification failed:', error instanceof Error ? error.message : error);
    console.error(
      'Check that PostgreSQL is running and SQL_HOST, SQL_PORT, SQL_DB_NAME, SQL_USER, and SQL_PASSWORD in .env are correct.',
    );
    process.exitCode = 1;
  } finally {
    await pool.end().catch(() => undefined);
  }
}

main();
