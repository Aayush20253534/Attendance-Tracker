import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const asset = name => new URL('../public/' + name, import.meta.url);

test('manifest declares standalone mode and valid installable icons', async () => {
  const manifest = JSON.parse(await readFile(asset('manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  for (const size of [192,512]) {
    const icon = manifest.icons.find(row => row.sizes === size + 'x' + size);
    assert.ok(icon);
    const bytes = await readFile(asset(icon.src.slice(1)));
    assert.equal(bytes.subarray(1,4).toString(), 'PNG');
    assert.equal(bytes.readUInt32BE(16), size);
    assert.equal(bytes.readUInt32BE(20), size);
  }
});

test('service worker serves offline shell without caching API or cross-origin requests', async () => {
  const handlers = {};
  const saved = new Map();
  const cache = {
    addAll: async paths => {
      for (const route of paths) {
        const file = route.slice(1);
        if (!file) { saved.set(route, Buffer.from('<!doctype html><title>Attendance Tracker</title>')); continue; }
        saved.set(route, await readFile(asset(file)));
      }
    },
    match: async path => saved.get(path)
  };
  vm.runInNewContext(await readFile(asset('sw.js'),'utf8'), {
    self:{location:{origin:'https://attendance.test'},addEventListener:(event, cb) => handlers[event]=cb},
    caches:{open:async () => cache},
    URL, Response, fetch: async () => { throw new TypeError('offline'); }
  });
  let result;
  handlers.install({waitUntil: promise => { result = promise; }});
  await result;
  assert.ok(saved.has('/app.js'));
  const input = (url, method = 'GET', mode = 'cors') => {
    result = undefined;
    handlers.fetch({request:{url,method,mode},respondWith: promise => { result = promise; }});
    return result;
  };
  assert.ok(await input('https://attendance.test/history','GET','navigate'));
  assert.equal(input('https://attendance.test/api/data'), undefined);
  assert.equal(input('https://attendance.test/api/signup', 'POST'), undefined);
  assert.equal(input('https://other.test/app.js'), undefined);
});
