import { randomUUID } from 'node:crypto';
import { Router, type ErrorRequestHandler } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.js';
import { IMAGE_BUCKET, IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS, managedImagePath } from '../../shared/uploads.js';

export interface StoredImage { url: string }
export interface ImageStorage { save: (buffer: Buffer, client: SupabaseClient<Database>) => Promise<StoredImage> }

export async function removeStoredImages(urls: string[], client: SupabaseClient<Database>, projectUrl: string): Promise<string[]> {
  if (!urls.length) return [];
  const paths = urls.map(url => managedImagePath(url, projectUrl));
  if (paths.some(path => path === null)) return urls;
  try {
    const { data, error } = await client.storage.from(IMAGE_BUCKET).remove(paths as string[]);
    if (error) return urls;
    const removed = new Set(data.map(file => file.name));
    // RLS can filter rows without an error. Only report files confirmed by Storage as deleted.
    return urls.filter((_url, index) => !removed.has(paths[index]!));
  } catch { return urls; }
}

class StorageSetupError extends Error {}

// Use the verified caller's Supabase client so Storage RLS independently enforces admin access.
// No service-role key, separate storage credentials or client-selected object paths are needed.
export function createImageStorage(): ImageStorage {
  return {
    async save(buffer, client) {
      const objectName = `images/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;
      const bucket = client.storage.from(IMAGE_BUCKET);
      const { error } = await bucket.upload(objectName, buffer, {
        contentType: 'image/webp', cacheControl: '31536000', upsert: false,
      });
      if (error) {
        if (error.message === 'Bucket not found' || error.statusCode === '404') {
          throw new StorageSetupError('Image uploads need database setup. Run supabase/migrations/002_image_storage.sql in Supabase SQL Editor.');
        }
        throw error;
      }
      return { url: bucket.getPublicUrl(objectName).data.publicUrl };
    },
  };
}

class InvalidImage extends Error {}
export function imageUploadRouter(storage: ImageStorage) {
  const router = Router();
  const parse = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0, parts: 1 },
    fileFilter: (_req, file, callback) => {
      if (!IMAGE_TYPES.includes(file.mimetype)) callback(new InvalidImage('Use a JPEG, PNG or WebP image.'));
      else callback(null, true);
    },
  }).single('image');

  router.post('/images', (req, res, next) => {
    // This router is mounted after session verification. Check the role before buffering files.
    if (res.locals.role !== 'admin') { res.status(403).json({ error: 'Only admins can upload images.' }); return; }
    next();
  }, parse, async (req, res) => {
    if (!req.file) { res.status(400).json({ error: 'Choose an image to upload.' }); return; }
    let buffer: Buffer;
    let width: number;
    let height: number;
    try {
      const image = sharp(req.file.buffer, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: 'warning' });
      const metadata = await image.metadata();
      const formatMime = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
      if (!metadata.format || !(metadata.format in formatMime) ||
        formatMime[metadata.format as keyof typeof formatMime] !== req.file.mimetype || (metadata.pages ?? 1) > 1) {
        throw new InvalidImage();
      }
      // Auto-orient, bound dimensions and re-encode. Sharp strips metadata by default.
      const result = await image.rotate().resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
      buffer = result.data; width = result.info.width; height = result.info.height;
    } catch {
      res.status(400).json({ error: 'Cannot read this image. Use a non-animated JPEG, PNG or WebP up to 20 megapixels.' }); return;
    }
    try {
      const { url } = await storage.save(buffer, res.locals.db as SupabaseClient<Database>);
      res.status(201).json({ url, width, height, size: buffer.length });
    } catch (error) {
      if (error instanceof StorageSetupError) { res.status(503).json({ error: error.message }); return; }
      console.error('Image storage write failed. Check the Supabase Storage bucket, policies and usage limits.');
      res.status(502).json({ error: 'Image upload failed. Check Supabase Storage setup and usage limits, then try again.' });
    }
  });
  const uploadError: ErrorRequestHandler = (error, _req, res, next) => {
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'Image must be 5 MiB or smaller.' : 'Upload one image using the image field, without extra form fields.' });
    } else if (error instanceof InvalidImage) res.status(415).json({ error: error.message });
    else next(error);
  };
  router.use(uploadError);
  return router;
}
