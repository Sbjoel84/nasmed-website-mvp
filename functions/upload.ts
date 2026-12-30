// Neon Function that stores uploads in Neon Object Storage.
//   POST /upload?kind=receipts|avatars|posters|publications   (body = the file)
//   GET  /r/<key>   short-lived link to a private receipt
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { attachDatabasePool } from '@neon/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import pg from 'pg';

const s3 = new S3Client({ forcePathStyle: true });
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
attachDatabasePool(pool);

const TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

// who: 'anyone' still needs a token, but a signed-out visitor's token is enough.
const KINDS = {
  receipts: { who: 'anyone', maxMb: 5, ext: ['pdf', 'jpg', 'jpeg', 'png'] },
  avatars: { who: 'member', maxMb: 3, ext: ['jpg', 'jpeg', 'png', 'webp'] },
  posters: { who: 'admin', maxMb: 8, ext: ['jpg', 'jpeg', 'png', 'webp'] },
  publications: { who: 'admin', maxMb: 20, ext: ['pdf'] },
} as const;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

const reply = (status: number, body: unknown) => Response.json(body, { status, headers: cors });

async function caller(request: Request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return null;
  try {
    return (await jwtVerify(token, jwks)).payload;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    // Receipt links carry a random id, so only people who can read the record know them.
    const receipt = url.pathname.match(/^\/r\/([0-9a-f-]{36}\.(pdf|jpg|jpeg|png))$/);
    if (request.method === 'GET' && receipt) {
      const signed = await getSignedUrl(
        s3,
        new GetObjectCommand({ Bucket: 'receipts', Key: receipt[1] }),
        { expiresIn: 300 },
      );
      return Response.redirect(signed, 302);
    }

    if (request.method !== 'POST' || url.pathname !== '/upload') return reply(404, { error: 'Not found' });

    const kind = url.searchParams.get('kind') as keyof typeof KINDS;
    const rules = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
    if (!rules) return reply(400, { error: 'Unknown upload type' });

    const user = await caller(request);
    if (!user) return reply(401, { error: 'Please refresh the page and try again.' });
    const signedIn = user.role === 'authenticated';
    if (rules.who !== 'anyone' && !signedIn) return reply(403, { error: 'Please sign in first.' });
    if (rules.who === 'admin') {
      const { rowCount } = await pool.query(
        "SELECT 1 FROM public.profiles WHERE id::text = $1 AND role = 'admin'",
        [user.sub],
      );
      if (!rowCount) return reply(403, { error: 'Admins only.' });
    }

    const ext = (url.searchParams.get('ext') ?? '').toLowerCase();
    if (!(rules.ext as readonly string[]).includes(ext)) {
      return reply(415, { error: `Allowed file types: ${rules.ext.join(', ')}` });
    }
    const tooBig = () => reply(413, { error: `File must be ${rules.maxMb} MB or smaller.` });
    const limit = rules.maxMb * 1024 * 1024;
    if (Number(request.headers.get('content-length')) > limit) return tooBig();
    const body = new Uint8Array(await request.arrayBuffer());
    if (!body.length) return reply(400, { error: 'The file is empty.' });
    if (body.length > limit) return tooBig();

    // A new key every time, so nobody can overwrite someone else's file.
    const key = `${crypto.randomUUID()}.${ext}`;
    const bucket = kind === 'receipts' ? 'receipts' : 'media';
    const objectKey = kind === 'receipts' ? key : `${kind}/${key}`;
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: objectKey, Body: body, ContentType: TYPES[ext] }));

    const publicUrl = kind === 'receipts'
      ? `${url.origin.replace(/^http:/, 'https:')}/r/${key}`
      : `${process.env.AWS_ENDPOINT_URL_S3}/media/${objectKey}`;
    return reply(200, { url: publicUrl });
  },
};
