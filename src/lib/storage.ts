// File uploads (avatars, receipts, posters, event fliers).
// Supabase Storage is gone; this is replaced in migration step 4.
// Until then uploads fail with a clear message instead of a crash.

export type Bucket = 'avatars' | 'receipts' | 'posters' | 'publications';

export async function uploadFile(_bucket: Bucket, _path: string, _file: File): Promise<string> {
  throw new Error('File uploads are temporarily unavailable while storage is being migrated.');
}
