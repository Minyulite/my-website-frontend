import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/database.js';
import { createImageStorage } from '../src/images.js';

test('Supabase SDK sends caller authorization and image bytes to Storage without a service key', async () => {
  const requests: Request[] = [];
  const client = createClient<Database>('https://example.supabase.co', 'test-publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: 'Bearer caller-token' },
      fetch: async (input, init) => {
        const req = new Request(input, init);
        requests.push(req);
        return new Response(JSON.stringify({ Id: 'object-id', Key: new URL(req.url).pathname }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      },
    },
  });
  const image = Buffer.from('processed-webp-fixture');
  const result = await createImageStorage().save(image, client);
  assert.equal(requests.length, 1, 'getPublicUrl must not make a separate privileged request');
  const req = requests[0];
  assert.equal(req.method, 'POST');
  assert.equal(req.headers.get('authorization'), 'Bearer caller-token');
  assert.equal(req.headers.get('apikey'), 'test-publishable-key');
  assert.equal(req.headers.get('content-type'), 'image/webp');
  assert.equal(req.headers.get('x-upsert'), 'false');
  assert.equal(req.headers.get('cache-control'), 'max-age=31536000');
  assert.deepEqual(Buffer.from(await req.arrayBuffer()), image);
  assert.match(req.url, /\/storage\/v1\/object\/portfolio-images\/images\//);
  assert.equal(result.url, req.url.replace('/object/', '/object/public/'));
});
