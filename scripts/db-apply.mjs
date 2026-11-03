// Applies one or more .sql files to the Neon database.
// Usage: node --env-file=.env.local scripts/db-apply.mjs db/schema.sql [more.sql ...]
// Uses the direct (unpooled) connection, which is what Neon recommends for migrations.
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL_UNPOOLED (or DATABASE_URL) is not set. Add it to .env.local.');
  process.exit(1);
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('Pass at least one .sql file.');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  for (const file of files) {
    const sql = await readFile(file, 'utf8');
    await client.query(sql);
    console.log(`applied ${file}`);
  }
} catch (err) {
  console.error(`failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
