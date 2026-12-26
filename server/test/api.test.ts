import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp, type ClientFactory } from '../src/app.js';
import { seedPortfolio } from '../../shared/seed.js';
import { portfolioSchema } from '../../shared/portfolio.js';

const config = { supabaseUrl: 'https://example.supabase.co', supabaseKey: 'test', origins: ['https://portfolio.example'] };
function fixture({ role = 'admin', valid = true, conflict = false, dbError = false } = {}) {
  let written: unknown;
  let writeFilters: unknown[] = [];
  const factory = ((token?: string) => ({
    auth: { getUser: async () => ({ data: { user: valid ? { id: 'owner' } : null }, error: valid ? null : new Error('invalid') }) },
    from: (table: string) => {
      const builder = {
        select: () => builder,
        eq: (...args: unknown[]) => { if (written) writeFilters.push(args); return builder; },
        update: (body: unknown) => { assert.ok(token, 'writes must use caller credentials'); written = body; return builder; },
        single: async () => ({ data: dbError ? null : { content: seedPortfolio, version: 0, updated_at: '2026-01-01' }, error: dbError ? new Error('private DB details') : null }),
        maybeSingle: async () => table === 'admins'
          ? { data: role === 'admin' ? { user_id: 'owner' } : null, error: null }
          : { data: conflict ? null : { ...(written as object), updated_at: '2026-01-02' }, error: null },
      };
      return builder;
    },
  })) as unknown as ClientFactory;
  return { app: createApp(config, factory), written: () => written, filters: () => writeFilters };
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
