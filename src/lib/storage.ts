// File uploads (avatars, receipts, posters, event fliers, publications).
// Files go to Neon Object Storage through the upload function (functions/upload.ts).
import db from './neonClient';

export type Bucket = 'avatars' | 'receipts' | 'posters' | 'publications';

const uploadUrl = (import.meta.env.VITE_UPLOAD_URL as string | undefined)?.replace(/\/+$/, '');

async function accessToken(): Promise<string | undefined> {
  const { data } = await db.auth.getSession({ query: {} });
  if (data?.session?.token) return data.session.token;
  // Signed-out applicants upload receipts with the visitor token.
  return (await db.auth.getAnonymousToken()).data?.token;
}

/** Uploads a file and returns its URL. The server picks the file name. */
export async function uploadFile(bucket: Bucket, path: string, file: File): Promise<string> {
  if (!uploadUrl) throw new Error('File uploads are not set up yet (VITE_UPLOAD_URL is missing).');
  const ext = (file.name || path).split('.').pop() ?? '';
  const response = await fetch(`${uploadUrl}/upload?kind=${bucket}&ext=${encodeURIComponent(ext)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/octet-stream' },
    body: file,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.url) throw new Error(result.error || 'Upload failed. Please try again.');
  return result.url;
}
