// Makes an existing Neon Auth user an admin.
// Usage: npm run db:promote-admin -- someone@example.com
//
// Sets both:
//   profiles.role = 'admin'          -> admin panel access + database rules (db/rls.sql)
//   neon_auth."user".role = 'admin'  -> lets the admin panel create member accounts
// The user must have signed up first (membership page or sign-up).
import pg from 'pg';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run db:promote-admin -- <email>');
  process.exit(1);
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query('BEGIN');
  const { rows } = await client.query(
    'SELECT id, name, email FROM neon_auth."user" WHERE lower(email) = $1',
    [email],
  );
  if (rows.length === 0) {
    throw new Error(`No Neon Auth user with email ${email}. Sign up first, then re-run.`);
  }
  const user = rows[0];

  await client.query('UPDATE neon_auth."user" SET role = \'admin\' WHERE id = $1', [user.id]);
  // Create the profile if sign-up didn't, otherwise just promote it.
  await client.query(
    `INSERT INTO public.profiles (id, email, full_name, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (id) DO UPDATE SET role = 'admin'`,
    [user.id, user.email, user.name],
  );
  await client.query('COMMIT');
  console.log(`${user.email} is now an admin. Sign out and back in to pick it up.`);
} catch (err) {
  await client.query('ROLLBACK');
  console.error(`failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
