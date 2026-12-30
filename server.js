import express from 'express';
import { request as httpsRequest } from 'https';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// Sign-in: forward /neon-auth to Neon Auth, so its session cookie belongs to this site.
// Same job as the Vite proxy in development (vite.config.ts).
try { process.loadEnvFile(join(__dirname, '.env')); } catch { /* the host sets the variables */ }
const authBase = process.env.NEON_AUTH_BASE_URL?.replace(/\/+$/, '');
if (!authBase) console.warn('NEON_AUTH_BASE_URL is not set: sign-in will not work.');

app.use('/neon-auth', (req, res) => {
  if (!authBase) return res.status(503).json({ message: 'Sign-in is not configured on the server.' });
  const target = new URL(authBase + req.url);
  const headers = { ...req.headers, host: target.host };
  for (const name of Object.keys(headers)) if (name.startsWith('x-forwarded-')) delete headers[name];

  const upstream = httpsRequest(target, { method: req.method, headers }, reply => {
    res.writeHead(reply.statusCode, reply.headers);
    reply.pipe(res);
  });
  upstream.on('error', () => {
    if (!res.headersSent) res.status(502).json({ message: "Couldn't reach the sign-in service." });
  });
  req.pipe(upstream);
});

// Serve built static files
app.use(express.static(join(__dirname, 'dist')));

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// SPA fallback — send index.html for every unmatched route (Express 4 + 5 compatible)
app.use((_req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => console.log(`NASMED running on port ${PORT}`));
