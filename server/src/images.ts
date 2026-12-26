import { randomUUID } from 'node:crypto';
import { Router, type ErrorRequestHandler } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { Storage } from '@google-cloud/storage';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS } from '../../shared/uploads.js';

export interface StoredImage { url: string }
export interface ImageStorage { save: (buffer: Buffer) => Promise<StoredImage> }

// Uses Application Default Credentials: a local credential file or Render secret file.
// The browser never receives Google credentials or chooses an object path.
export function createImageStorage(bucketName: string): ImageStorage {
  const bucket = new Storage({ retryOptions: { totalTimeout: 30_000 } }).bucket(bucketName);
  return {
    async save(buffer) {
      const objectName = `images/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;
      await bucket.file(objectName).save(buffer, {
        resumable: false,
        preconditionOpts: { ifGenerationMatch: 0 },
        metadata: { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' },
      });
      return { url: `https://storage.googleapis.com/${bucket.name}/${objectName}` };
    },
  };
}

class InvalidImage extends Error {}
export function imageUploadRouter(storage?: ImageStorage) {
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
    if (!storage) { res.status(503).json({ error: 'Image uploads are not configured. Set GCS_BUCKET_NAME and Google credentials on the backend.' }); return; }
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
      const { url } = await storage!.save(buffer); // Configuration checked before multipart parsing.
      res.status(201).json({ url, width, height, size: buffer.length });
    } catch {
      console.error('Image storage write failed. Check Google credentials, bucket name and bucket permissions.');
      res.status(502).json({ error: 'Image upload failed. Check the backend Google Cloud configuration and try again.' });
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
