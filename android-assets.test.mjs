import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assetPaths, stage } from './tools/stage-android.mjs';

test('APK recebe todos os dados e módulos offline sem incluir arquivos de desenvolvimento', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'bcl-package-'));
  try {
    const target = join(parent, 'www');
    const paths = await stage(target);
    assert.deepEqual(paths, await assetPaths());
    assert.equal(paths.filter(path => /^data\/national\//.test(path)).length, 26);
    assert.equal(paths.filter(path => /^data\/rn\/rn-/.test(path)).length, 7);
    assert.ok(paths.includes('atlas.html'));
    assert.ok(paths.includes('src/atlas-progress.mjs'));
    assert.ok(paths.includes('index.html'));
    assert.ok(paths.includes('vendor/Three-LICENSE.txt'));
    assert.ok(!paths.some(path => /(^|\/)(?:\.git|android|tools|tests)(?:\/|$)|\.test\.|^sw\.js$/.test(path)));
    for (const path of paths) {
      assert.deepEqual(await readFile(join(target, path)), await readFile(new URL(path, import.meta.url)), path);
    }
    await assert.rejects(stage(target), { code: 'EEXIST' });
    assert.deepEqual((await readdir(target)).sort(), [...new Set(paths.map(p => p.split('/')[0]))].sort());
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

test('origem Android não registra service worker, PWA conserva o registro', async () => {
  const source = await readFile(new URL('./src/atlas.mjs', import.meta.url), 'utf8');
  assert.match(source, /location\.origin === 'https:\/\/appassets\.androidplatform\.net'/);
  assert.match(source, /!packaged && 'serviceWorker' in navigator && isSecureContext/);
  const manifest = await readFile(new URL('./android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  assert.doesNotMatch(manifest, /<uses-permission/);
  assert.match(manifest, /android:usesCleartextTraffic="false"/);
  assert.doesNotMatch(manifest, /android:enableOnBackInvokedCallback="false"/);
  const activity = await readFile(new URL('./android/app/src/main/java/br/com/juniordev830/cycling/MainActivity.java', import.meta.url), 'utf8');
  assert.match(activity, /extends ComponentActivity/);
  assert.match(activity, /getOnBackPressedDispatcher\(\)\.addCallback\(this, webBack\)/);
  assert.match(activity, /webBack\.setEnabled\(webView\.canGoBack\(\)\)/);
  assert.doesNotMatch(activity, /void onBackPressed\s*\(/);
});

test('app exclui explicitamente dados de backup e transferência em todas as áreas Android', async () => {
  const root = './android/app/src/main/';
  const manifest = await readFile(new URL(root + 'AndroidManifest.xml', import.meta.url), 'utf8');
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:fullBackupContent="@xml\/backup_rules"/);
  assert.match(manifest, /android:dataExtractionRules="@xml\/data_extraction_rules"/);
  const domains = ['root', 'file', 'database', 'sharedpref', 'external',
    'device_root', 'device_file', 'device_database', 'device_sharedpref'].sort();
  const legacy = await readFile(new URL(root + 'res/xml/backup_rules.xml', import.meta.url), 'utf8');
  const current = await readFile(new URL(root + 'res/xml/data_extraction_rules.xml', import.meta.url), 'utf8');
  function checkExclusions(xml) {
    assert.doesNotMatch(xml, /<include\b/);
    const excluded = [...xml.matchAll(/<exclude domain="([^"]+)" path="\."\s*\/>/g)].map(m => m[1]).sort();
    assert.deepEqual(excluded, domains);
  }
  checkExclusions(legacy.match(/<full-backup-content>([\s\S]*?)<\/full-backup-content>/)[1]);
  for (const section of ['cloud-backup', 'device-transfer']) {
    const block = current.match(new RegExp('<' + section + '>([\\s\\S]*?)</' + section + '>'));
    assert.ok(block, section);
    checkExclusions(block[1]);
  }
});
