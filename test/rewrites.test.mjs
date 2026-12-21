import assert from 'node:assert/strict';
import { test } from 'node:test';
import config from '../next.config.mjs';

test('uses same-origin /api rewrites only when an upstream is configured', async t => {
  const original = process.env.ATTENDANCE_API_ORIGIN;
  t.after(() => {
    if (original === undefined) delete process.env.ATTENDANCE_API_ORIGIN;
    else process.env.ATTENDANCE_API_ORIGIN = original;
  });
  delete process.env.ATTENDANCE_API_ORIGIN;
  assert.deepEqual(await config.rewrites(), []);
  process.env.ATTENDANCE_API_ORIGIN = 'https://example.onrender.com/';
  assert.deepEqual(await config.rewrites(), {
    beforeFiles:[{source:'/api/:path*',destination:'https://example.onrender.com/api/:path*'}],
  });
  process.env.ATTENDANCE_API_ORIGIN = 'https://example.onrender.com/api';
  await assert.rejects(config.rewrites(), /Render HTTPS origin/);
});
