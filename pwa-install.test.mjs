import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const base = new URL('https://example.test/jogos/ciclismo/');
const read = path => readFileSync(new URL(path, import.meta.url));
const manifestPath = 'manifest.webmanifest';
const manifest = JSON.parse(read(manifestPath));
const manifestUrl = new URL(manifestPath, base);
const start = new URL(manifest.start_url, manifestUrl);
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function relative(url) {
  assert.equal(url.origin, base.origin);
  assert.ok(url.pathname.startsWith(base.pathname), String(url));
  return decodeURIComponent(url.pathname.slice(base.pathname.length));
}

test('o app abre o atlas no mesmo escopo, inclusive hospedado em subpasta', () => {
  const scope = new URL(manifest.scope, manifestUrl);
  const id = new URL(manifest.id, start);
  assert.equal(scope.href, base.href);
  assert.equal(relative(start), 'atlas.html');
  assert.equal(relative(id), relative(start));
  assert.equal(manifest.display, 'standalone');
  const html = read(relative(start)).toString();
  assert.match(html, /<link\b[^>]*\brel="manifest"[^>]*\bhref="manifest\.webmanifest"/i);
});

test('os ícones instaláveis são PNGs das dimensões declaradas', () => {
  const roles = new Set();
  for (const icon of manifest.icons) {
    assert.equal(icon.type, 'image/png');
    const file = read(relative(new URL(icon.src, manifestUrl)));
    assert.deepEqual(file.subarray(0, 8), pngSignature);
    assert.equal(file.toString('ascii', 12, 16), 'IHDR');
    const size = `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`;
    assert.equal(icon.sizes, size);
    for (const purpose of (icon.purpose ?? 'any').split(/\s+/)) roles.add(`${size} ${purpose}`);
  }
  assert.ok(roles.has('192x192 any'));
  assert.ok(roles.has('512x512 maskable'));
});

test('a instalação usa o cache do atlas e inclui manifesto e ícones offline', async () => {
  const events = new Map();
  const entries = new Set();
  const cacheNames = new Set();
  runInNewContext(read('sw.js').toString(), {
    URL,
    self: { registration: { scope: base.href }, addEventListener: (name, handler) => events.set(name, handler) },
    caches: { open: async name => {
      cacheNames.add(name);
      return { addAll: async paths => paths.forEach(path => entries.add(path)) };
    } },
  });
  let installed;
  events.get('install')({ waitUntil: promise => { installed = promise; } });
  assert.ok(installed);
  await installed;
  assert.equal(cacheNames.size, 1);
  const initialStageCache = read('src/atlas.mjs').toString().match(/caches\.open\('(bcl-v\d+)'\)/)?.[1];
  assert.ok(initialStageCache, 'O atlas deve ter uma chave explícita para a primeira etapa offline');
  assert.ok(cacheNames.has(initialStageCache), 'O atlas deve armazenar a primeira etapa no mesmo cache instalado pelo worker');
  for (const required of [relative(start), manifestPath, ...manifest.icons.map(icon => relative(new URL(icon.src, manifestUrl)))]) {
    assert.ok(entries.has(required), required);
  }
  for (const entry of entries) {
    assert.ok(statSync(new URL(relative(new URL(entry, base)), import.meta.url)).isFile(), entry);
  }
});
