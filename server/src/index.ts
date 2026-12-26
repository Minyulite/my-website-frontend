import { createApp } from './app.js';
import { createImageStorage } from './images.js';

const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, FRONTEND_ORIGINS, PORT = '3001' } = process.env;
if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !FRONTEND_ORIGINS) {
  throw new Error('Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and FRONTEND_ORIGINS in the server environment.');
}
const origins = FRONTEND_ORIGINS.split(',').map(value => value.trim()).filter(Boolean);
for (const origin of origins) {
  if (new URL(origin).origin !== origin) throw new Error('FRONTEND_ORIGINS must contain exact origins without trailing slashes.');
}
const images = process.env.GCS_BUCKET_NAME ? createImageStorage(process.env.GCS_BUCKET_NAME) : undefined;
const app = createApp({ supabaseUrl: SUPABASE_URL, supabaseKey: SUPABASE_PUBLISHABLE_KEY, origins }, undefined, images);
const server = app.listen(Number(PORT), '0.0.0.0', () => console.log(`Portfolio API listening on port ${PORT}`));
process.on('SIGTERM', () => server.close());
