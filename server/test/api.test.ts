import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp, type ClientFactory } from '../src/app.js';
import { seedPortfolio } from '../../shared/seed.js';
import { portfolioSchema } from '../../shared/portfolio.js';
import sharp from 'sharp';
import type { ImageStorage } from '../src/images.js';
import { MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS } from '../../shared/uploads.js';

const config = { supabaseUrl: 'https://example.supabase.co', supabaseKey: 'test', origins: ['https://portfolio.example'] };
function fixture({ role = 'admin', valid = true, conflict = false, dbError = false, images, storageError, saveError = false, emptyRemoval = false }: {
  role?: string; valid?: boolean; conflict?: boolean; dbError?: boolean; images?: ImageStorage;
  storageError?: { message: string; statusCode: string };
  saveError?: boolean; emptyRemoval?: boolean;
} = {}) {
  let written: unknown;
  let writeFilters: unknown[] = [];
  const uploads: { token?: string; bucket: string; path: string; options: unknown }[] = [];
  const deletions: { token?: string; bucket: string; paths: string[] }[] = [];
  const factory = ((token?: string) => ({
    auth: { getUser: async () => ({ data: { user: valid ? { id: 'owner' } : null }, error: valid ? null : new Error('invalid') }) },
    storage: { from: (bucket: string) => ({
      upload: async (path: string, _buffer: Buffer, options: unknown) => {
        uploads.push({ token, bucket, path, options });
        return { data: storageError ? null : { path }, error: storageError || null };
      },
      getPublicUrl: (path: string) => ({ data: { publicUrl: `https://example.supabase.co/storage/v1/object/public/${bucket}/${path}` } }),
      remove: async (paths: string[]) => {
        assert.ok(written, 'portfolio must be saved before files are deleted');
        deletions.push({ token, bucket, paths });
        return { data: emptyRemoval ? [] : paths.map(name => ({ name })), error: storageError || null };
      },
    }) },
    from: (table: string) => {
      const builder = {
        select: () => builder,
        eq: (...args: unknown[]) => { if (written) writeFilters.push(args); return builder; },
        update: (body: unknown) => { assert.ok(token, 'writes must use caller credentials'); written = body; return builder; },
        single: async () => ({ data: dbError ? null : { content: seedPortfolio, version: 0, updated_at: '2026-01-01' }, error: dbError ? new Error('private DB details') : null }),
        maybeSingle: async () => table === 'admins'
          ? { data: role === 'admin' ? { user_id: 'owner' } : null, error: null }
          : { data: conflict || saveError ? null : { ...(written as object), updated_at: '2026-01-02' }, error: saveError ? new Error('save failed') : null },
      };
      return builder;
    },
  })) as unknown as ClientFactory;
  return { app: createApp(config, factory, images), written: () => written, filters: () => writeFilters, uploads, deletions };
}
test('public visitors can read portfolio; credentials are not needed', async () => {
  const { app } = fixture();
  const response = await request(app).get('/api/portfolio').expect(200);
  assert.equal(response.body.content.profile.name, seedPortfolio.profile.name);
});
test('missing or invalid tokens cannot write', async () => {
  await request(fixture().app).put('/api/portfolio').send({}).expect(401);
  await request(fixture({ valid: false }).app).put('/api/portfolio').set('Authorization', 'Bearer bad').send({}).expect(401);
});
test('viewer cannot update even when providing an admin role in the payload', async () => {
  const f = fixture({ role: 'viewer' });
  await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer viewer').send({ role: 'admin', content: seedPortfolio, version: 0 }).expect(403);
  assert.equal(f.written(), undefined);
});
test('authenticated identity gets role from database and is not cached', async () => {
  const response = await request(fixture({ role: 'viewer' }).app).get('/api/me').set('Authorization', 'Bearer viewer').expect(200);
  assert.equal(response.body.role, 'viewer');
  assert.equal(response.headers['cache-control'], 'no-store');
});
test('admin saves valid content with caller credentials and version guard', async () => {
  const f = fixture();
  const result = await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send({ content: seedPortfolio, version: 4 }).expect(200);
  assert.equal(result.body.version, 5);
  assert.deepEqual(f.filters(), [['id', 1], ['version', 4]]);
});
test('conflicting saves return 409 instead of silently overwriting', async () => {
  await request(fixture({ conflict: true }).app).put('/api/portfolio').set('Authorization', 'Bearer owner').send({ content: seedPortfolio, version: 0 }).expect(409);
});
test('admin input rejects unexpected fields, unsafe URLs and invalid dates', async () => {
  for (const patch of [{ name: '' }, { imageUrl: 'javascript:alert(1)' }, { birthDate: '2026-02-30' }, { birthDate: '9999-99-99' }, { role: 'admin' }]) {
    const content = structuredClone(seedPortfolio);
    Object.assign(content.profile, patch);
    await request(fixture().app).put('/api/portfolio').set('Authorization', 'Bearer owner').send({ content, version: 0 }).expect(400);
  }
});
test('schema accepts original content and rejects reversed dates and duplicate IDs', () => {
  assert.equal(portfolioSchema.safeParse(seedPortfolio).success, true);
  const content = structuredClone(seedPortfolio);
  content.experience[0].startDate = '2026-01-02'; content.experience[0].endDate = '2026-01-01';
  assert.equal(portfolioSchema.safeParse(content).success, false);
  content.experience[0].endDate = ''; content.experience.push(content.experience[0]);
  assert.equal(portfolioSchema.safeParse(content).success, false);
});
test('database errors do not disclose internal details', async () => {
  const response = await request(fixture({ dbError: true }).app).get('/api/portfolio').expect(503);
  assert.ok(!JSON.stringify(response.body).includes('private DB details'));
});
test('malformed JSON is 400 and oversized requests are 413', async () => {
  await request(fixture().app).put('/api/portfolio').set('Content-Type', 'application/json').send('{broken').expect(400);
  await request(fixture().app).put('/api/portfolio').send({ value: 'x'.repeat(1_100_000) }).expect(413);
});
test('CORS only allows the configured frontend origin', async () => {
  const { app } = fixture();
  const allowed = await request(app).get('/health').set('Origin', config.origins[0]).expect(200);
  assert.equal(allowed.headers['access-control-allow-origin'], config.origins[0]);
  const other = await request(app).get('/health').set('Origin', 'https://other.example').expect(200);
  assert.equal(other.headers['access-control-allow-origin'], undefined);
});

const testImageUrl = 'https://example.supabase.co/storage/v1/object/public/portfolio-images/images/test.webp';
const fakeImages: ImageStorage = { save: async () => ({ url: testImageUrl }) };
const pngImage = () => sharp({ create: { width: 32, height: 24, channels: 3, background: '#27654f' } }).png().toBuffer();

test('anonymous, expired sessions and viewers cannot upload images', async () => {
  for (const [options, token, status] of [
    [{}, '', 401], [{ valid: false }, 'bad', 401], [{ role: 'viewer' }, 'viewer', 403],
  ] as const) {
    const call = request(fixture({ ...options, images: fakeImages }).app).post('/api/uploads/images');
    if (token) call.set('Authorization', `Bearer ${token}`);
    await call.attach('image', await pngImage(), { filename: 'photo.png', contentType: 'image/png' }).expect(status);
  }
});
test('admin uploads re-encode actual image bytes as metadata-free WebP', async () => {
  let stored: Buffer | undefined;
  const images: ImageStorage = { save: async buffer => { stored = buffer; return { url: testImageUrl }; } };
  const input = await sharp(await pngImage()).withMetadata().png().toBuffer();
  assert.ok((await sharp(input).metadata()).exif);
  const result = await request(fixture({ images }).app).post('/api/uploads/images').set('Authorization', 'Bearer owner')
    .attach('image', input, { filename: '../../untrusted.png', contentType: 'image/png' }).expect(201);
  assert.equal(result.body.url, testImageUrl);
  const metadata = await sharp(stored).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.width, 32); assert.equal(metadata.height, 24);
  assert.equal(metadata.exif, undefined); assert.equal(metadata.icc, undefined);
  assert.equal(result.body.size, stored?.length);
});
test('JPEG, PNG and WebP are accepted and oversized dimensions are resized', async () => {
  for (const format of ['jpeg', 'png', 'webp'] as const) {
    const input = await sharp({ create: { width: 2200, height: 1100, channels: 3, background: '#123456' } })[format]().toBuffer();
    const result = await request(fixture({ images: fakeImages }).app).post('/api/uploads/images').set('Authorization', 'Bearer owner')
      .attach('image', input, { filename: `image.${format}`, contentType: `image/${format}` }).expect(201);
    assert.equal(result.body.width, 1920); assert.equal(result.body.height, 960);
  }
});
test('default storage uses the verified caller, public image bucket and unique non-overwriting paths', async () => {
  const f = fixture();
  for (let i = 0; i < 2; i++) {
    const result = await request(f.app).post('/api/uploads/images').set('Authorization', 'Bearer owner')
      .attach('image', await pngImage(), { filename: 'photo.png', contentType: 'image/png' }).expect(201);
    const upload = f.uploads[i];
    assert.equal(upload.token, 'owner');
    assert.equal(upload.bucket, 'portfolio-images');
    assert.match(upload.path, /^images\/\d{4}-\d{2}\/[0-9a-f-]{36}\.webp$/);
    assert.deepEqual(upload.options, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
    assert.equal(result.body.url, `https://example.supabase.co/storage/v1/object/public/portfolio-images/${upload.path}`);
  }
  assert.notEqual(f.uploads[0].path, f.uploads[1].path);
});
test('missing Supabase bucket returns an actionable setup error', async () => {
  const result = await request(fixture({ storageError: { message: 'Bucket not found', statusCode: '404' } }).app)
    .post('/api/uploads/images').set('Authorization', 'Bearer owner')
    .attach('image', await pngImage(), { filename: 'photo.png', contentType: 'image/png' }).expect(503);
  assert.match(result.body.error, /002_image_storage.sql/);
});
test('Storage RLS denial does not return a successful upload URL', async () => {
  const result = await request(fixture({ storageError: { message: 'new row violates row-level security policy', statusCode: '403' } }).app)
    .post('/api/uploads/images').set('Authorization', 'Bearer owner')
    .attach('image', await pngImage(), { filename: 'photo.png', contentType: 'image/png' }).expect(502);
  assert.equal(result.body.url, undefined);
  assert.match(result.body.error, /Supabase Storage/);
});
test('missing files, wrong form fields, SVG and spoofed files do not reach storage', async () => {
  let writes = 0;
  const f = fixture({ images: { save: async () => { writes++; return { url: testImageUrl }; } } });
  const call = () => request(f.app).post('/api/uploads/images').set('Authorization', 'Bearer owner');
  await call().expect(400);
  await call().attach('wrongField', await pngImage(), 'image.png').expect(400);
  await call().attach('image', Buffer.from('<svg/>'), { filename: 'x.svg', contentType: 'image/svg+xml' }).expect(415);
  await call().attach('image', Buffer.from('<svg/>'), { filename: 'x.png', contentType: 'image/png' }).expect(400);
  await call().attach('image', await pngImage(), { filename: 'x.jpg', contentType: 'image/jpeg' }).expect(400);
  assert.equal(writes, 0);
});
test('file and pixel limits reject oversized images before storage', async () => {
  const f = fixture({ images: { save: async () => { assert.fail('must not store rejected images'); } } });
  await request(f.app).post('/api/uploads/images').set('Authorization', 'Bearer owner')
    .attach('image', Buffer.alloc(MAX_IMAGE_BYTES + 1), { filename: 'large.png', contentType: 'image/png' }).expect(413);
  const input = await sharp({ create: { width: 5000, height: Math.ceil(MAX_IMAGE_PIXELS / 5000) + 1, channels: 3, background: '#ffffff' } }).png().toBuffer();
  await request(f.app).post('/api/uploads/images').set('Authorization', 'Bearer owner')
    .attach('image', input, { filename: 'pixels.png', contentType: 'image/png' }).expect(400);
});
test('storage failures do not disclose credentials or provider errors', async () => {
  const f = fixture({ images: { save: async () => { throw new Error('sensitive provider details'); } } });
  const result = await request(f.app).post('/api/uploads/images').set('Authorization', 'Bearer owner')
    .attach('image', await pngImage(), { filename: 'image.png', contentType: 'image/png' }).expect(502);
  assert.ok(!JSON.stringify(result.body).includes('sensitive provider details'));
});
test('upload preflight permits POST from the configured frontend', async () => {
  const result = await request(fixture().app).options('/api/uploads/images').set('Origin', config.origins[0])
    .set('Access-Control-Request-Method', 'POST').set('Access-Control-Request-Headers', 'authorization').expect(204);
  assert.match(result.headers['access-control-allow-methods'], /POST/);
});

const managedUrl = 'https://example.supabase.co/storage/v1/object/public/portfolio-images/images/2026-12/10000000-0000-4000-8000-000000000001.webp';
const deletionBody = () => ({ content: structuredClone(seedPortfolio), version: 0, deleteImageUrls: [managedUrl] });

test('admin file deletion runs after a successful save, uses caller credentials and deduplicates paths', async () => {
  const f = fixture();
  const body = deletionBody(); body.deleteImageUrls.push(managedUrl);
  const result = await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(body).expect(200);
  assert.deepEqual(result.body.imageDeletion.failedUrls, []);
  assert.deepEqual(f.deletions, [{ token: 'owner', bucket: 'portfolio-images', paths: ['images/2026-12/10000000-0000-4000-8000-000000000001.webp'] }]);
});
test('saves without an explicit deletion request keep stored files', async () => {
  const f = fixture();
  const body = deletionBody(); body.deleteImageUrls = []; body.content.profile.imageUrl = '';
  await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(body).expect(200);
  assert.equal(f.deletions.length, 0);
});
test('viewers and anonymous requests cannot schedule file deletion', async () => {
  const f = fixture({ role: 'viewer' });
  await request(f.app).put('/api/portfolio').send(deletionBody()).expect(401);
  await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer viewer').send(deletionBody()).expect(403);
  assert.equal(f.deletions.length, 0);
});
test('shared images, foreign project URLs, different buckets and malformed paths are rejected before saving', async () => {
  for (const url of [managedUrl.replace('example.supabase.co', 'other.supabase.co'), managedUrl.replace('portfolio-images', 'another-bucket'), managedUrl + '?download=1', '/assets/photo.jpg', managedUrl.replace('/images/2026-12/', '/images/../'), 'https://storage.googleapis.com/legacy/image.webp']) {
    const f = fixture(); const body = deletionBody(); body.deleteImageUrls = [url];
    await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(body).expect(400);
    assert.equal(f.written(), undefined); assert.equal(f.deletions.length, 0);
  }
  for (const section of ['profile', 'projects', 'experience', 'achievements', 'hobbies'] as const) {
    const f = fixture(); const body = deletionBody();
    if (section === 'profile') body.content.profile.imageUrl = managedUrl + '?cache=1';
    else body.content[section] = [{ ...body.content.experience[0], imageUrl: managedUrl }];
    await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(body).expect(400);
    assert.equal(f.written(), undefined); assert.equal(f.deletions.length, 0);
  }
});
test('invalid content, save conflicts and database failures leave image files intact', async () => {
  for (const [options, status] of [[{ conflict: true }, 409], [{ saveError: true }, 503]] as const) {
    const f = fixture(options);
    await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(deletionBody()).expect(status);
    assert.equal(f.deletions.length, 0);
  }
  const f = fixture(); const body = deletionBody(); body.content.profile.name = '';
  await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(body).expect(400);
  assert.equal(f.deletions.length, 0);
});
test('failed or RLS-filtered deletions return retry information while preserving the successful save', async () => {
  for (const options of [{ storageError: { message: 'private details', statusCode: '403' } }, { emptyRemoval: true }]) {
    const f = fixture(options);
    const result = await request(f.app).put('/api/portfolio').set('Authorization', 'Bearer owner').send(deletionBody()).expect(200);
    assert.equal(result.body.version, 1);
    assert.deepEqual(result.body.imageDeletion.failedUrls, [managedUrl]);
    assert.ok(!JSON.stringify(result.body).includes('private details'));
  }
});
