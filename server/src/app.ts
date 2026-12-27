import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { updateSchema } from '../../shared/portfolio.js';
import type { Database } from './database.js';
import { createImageStorage, imageUploadRouter, removeStoredImages, type ImageStorage } from './images.js';
import { managedImagePath } from '../../shared/uploads.js';

export interface Config { supabaseUrl: string; supabaseKey: string; origins: string[] }
export type ClientFactory = (token?: string) => SupabaseClient<Database>;

export function createApp(config: Config, factory?: ClientFactory, images: ImageStorage = createImageStorage()) {
  const client: ClientFactory = factory ?? ((token?: string) => createClient<Database>(config.supabaseUrl, config.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
  }));
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render's reverse proxy
  app.use(helmet());
  app.use(cors({ origin: config.origins, methods: ['GET', 'PUT', 'POST'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
  app.get('/api/portfolio', async (_req, res) => {
    const { data, error } = await client().from('portfolio').select('content,version,updated_at').eq('id', 1).single();
    if (error) { res.status(503).json({ error: 'Portfolio unavailable. Please try again later.' }); return; }
    res.json(data);
  });
  app.use('/api', async (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    const match = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '');
    if (!match) { res.status(401).json({ error: 'Sign in to continue.' }); return; }
    const db = client(match[1]);
    const { data, error } = await db.auth.getUser(match[1]);
    if (error || !data.user) { res.status(401).json({ error: 'Your session has expired. Please sign in again.' }); return; }
    const role = await db.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
    if (role.error) { res.status(503).json({ error: 'Unable to check account permissions.' }); return; }
    res.locals.db = db;
    res.locals.role = role.data ? 'admin' : 'viewer';
    res.locals.userId = data.user.id;
    next();
  });
  app.get('/api/me', (_req, res) => { res.json({ id: res.locals.userId, role: res.locals.role }); });
  app.use('/api/uploads', rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false }), imageUploadRouter(images));
  app.put('/api/portfolio', async (req, res) => {
    if (res.locals.role !== 'admin') { res.status(403).json({ error: 'Only admins can edit the portfolio.' }); return; }
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: 'Please check the portfolio fields.', issues: parsed.error.issues }); return; }
    const { content, version } = parsed.data;
    const deleteImageUrls = [...new Set(parsed.data.deleteImageUrls)];
    if (deleteImageUrls.some(url => !managedImagePath(url, config.supabaseUrl))) {
      res.status(400).json({ error: 'Only images uploaded to this project’s portfolio-images bucket can be deleted.' }); return;
    }
    const referenced = new Set([content.profile.imageUrl, ...[...content.projects, ...content.experience, ...content.achievements, ...content.hobbies].map(item => item.imageUrl)]
      .map(url => managedImagePath(url.split(/[?#]/, 1)[0], config.supabaseUrl)).filter(Boolean));
    if (deleteImageUrls.some(url => referenced.has(managedImagePath(url, config.supabaseUrl)))) {
      res.status(400).json({ error: 'An image marked for deletion is still used elsewhere. Clear its other uses before saving, or keep the stored file.' }); return;
    }
    const db = res.locals.db as SupabaseClient<Database>;
    const { data, error } = await db.from('portfolio').update({ content, version: version + 1 })
      .eq('id', 1).eq('version', version).select('content,version,updated_at').maybeSingle();
    if (error) { res.status(503).json({ error: 'Unable to save the portfolio.' }); return; }
    if (!data) { res.status(409).json({ error: 'Someone saved a newer version. Reload the editor before saving again.' }); return; }
    // Save first: invalid inputs, database failures and stale versions must never delete files.
    // Storage's DELETE policy also protects images referenced by the saved portfolio.
    const failedUrls = await removeStoredImages(deleteImageUrls, db, config.supabaseUrl);
    res.json({ ...data, imageDeletion: { failedUrls } });
  });
  app.use((_req, res) => { res.status(404).json({ error: 'Endpoint not found.' }); });
  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = error.status === 413 ? 413 : error.type === 'entity.parse.failed' ? 400 : 500;
    if (status === 500) console.error('API request failed:', error.message);
    res.status(status).json({ error: status === 413 ? 'Request too large.' : status === 400 ? 'Invalid JSON.' : 'Unexpected server error.' });
  };
  app.use(handleError);
  return app;
}
