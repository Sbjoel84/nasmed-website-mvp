import { createClient } from '@neon/neon-js';

// Public base URL: https://<endpoint-host>/<database>. Not a secret: the SDK derives
// the Neon Auth URL (<endpoint>.neonauth...) and the Data API URL (<endpoint>.apirest...)
// from it. Access control is enforced by Row Level Security in Postgres (db/rls.sql).
const neonUrl = import.meta.env.VITE_NEON_URL as string | undefined;

if (!neonUrl) {
  console.warn('VITE_NEON_URL is not set. Add it to your .env file.');
}

// allowAnonymous: signed-out visitors get an anonymous token so they can read published
// content and submit forms. Without it the SDK sends no token and every visitor query fails.
export const db = createClient(neonUrl || 'https://placeholder.invalid.neon.tech/neondb', {
  auth: { allowAnonymous: true },
});

export default db;
