import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixed = ['atlas.html', 'atlas.css', 'index.html', 'copa.css', 'styles.css',
  'mtb.js', 'copa.js', 'manifest.webmanifest', 'LICENSE', 'data/rn/LICENCAS.md',
  'data/photos.mjs', 'data/colors.mjs', 'data/atlas-data.mjs',
  'vendor/Three-LICENSE.txt', 'vendor/three.module.min.js', 'vendor/three.core.min.js'];
const groups = [
  ['assets', /^(?:[a-z0-9-]+\.webp|icon-(?:192|512)\.png)$/],
  ['src', /^[a-z-]+\.mjs$/],
  ['data/rn', /^rn-0[1-7]\.json$/],
  ['data/national', /^[a-z]{2}\.json$/],
];
export async function assetPaths() {
  const paths = new Set(fixed);
  for (const [dir, pattern] of groups) {
    for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
      if (entry.isFile() && pattern.test(entry.name)) paths.add(dir + '/' + entry.name);
    }
  }
  return [...paths].sort();
}
export async function stage(target) {
  // Only write into a fresh directory; never erase user files.
  await mkdir(target);
  const paths = await assetPaths();
  for (const path of paths) {
    const source = join(root, path);
    if (!(await stat(source)).isFile()) throw new Error('Missing runtime asset: ' + path);
    const destination = join(target, path);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
  }
  return paths;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) throw new Error('Usage: node tools/stage-android.mjs NEW_DIRECTORY');
  console.log('Empacotados', (await stage(resolve(process.argv[2]))).length, 'arquivos locais.');
}
