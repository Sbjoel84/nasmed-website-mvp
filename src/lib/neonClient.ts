import { createClient, defaultDeriveNeonUrls } from '@neon/neon-js';

// Public base URL: https://<endpoint-host>/<database>. Not a secret: the Data API URL
// (<endpoint>.apirest...) is derived from it. Access control is enforced by Row Level
// Security in Postgres (db/rls.sql).
const neonUrl = (import.meta.env.VITE_NEON_URL as string | undefined)
  || 'https://placeholder.invalid.neon.tech/neondb';

if (!import.meta.env.VITE_NEON_URL) {
  console.warn('VITE_NEON_URL is not set. Add it to your .env file.');
}

const { dataApi } = defaultDeriveNeonUrls(neonUrl);

export const db = createClient({
  auth: {
    // Neon Auth is reached through this site's own origin (/neon-auth), proxied by
    // Vite in development and a Render rewrite in production. That keeps the session
    // cookie first-party, so tracking protection can't drop it and signed-in requests
    // never silently fall back to anonymous.
    url: `${window.location.origin}/neon-auth`,
    // Signed-out visitors get an anonymous token so they can read published content
    // and submit forms.
    allowAnonymous: true,
  },
  dataApi: { url: dataApi },
});

export default db;
