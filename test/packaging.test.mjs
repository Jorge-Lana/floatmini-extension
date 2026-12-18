import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import JSZip from 'jszip';

const root = fileURLToPath(new URL('../', import.meta.url));
const ext = join(root, 'extension');
const files = readdirSync(ext, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile())
  .map(e => join(e.parentPath, e.name).slice(ext.length + 1).replaceAll('\\', '/'))
  .sort();
const version = JSON.parse(readFileSync(join(ext, 'manifest.json'), 'utf8')).version;

test('o ZIP do botão de download inclui todo o conteúdo de extension/', async () => {
  // Empacota em memória com as mesmas transformações de ?raw e ?inline do site.
  const result = await build({
    root, configFile: false, logLevel: 'silent',
    build: { write: false, minify: false, lib: {
      entry: join(root, 'src/utils/zipGenerator.ts'), formats: ['es']
    } }
  });
  const entry = [result].flat().flatMap(bundle => bundle.output).find(chunk => chunk.isEntry);
  const module = await import('data:text/javascript;base64,' + Buffer.from(entry.code).toString('base64'));
  const blob = await module.generateExtensionZip();
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  assert.deepEqual(Object.keys(zip.files).filter(name => !zip.files[name].dir).sort(), files);
});

test('CLI em caminho com espaços produz os dois pacotes com o manifest de cada navegador', async t => {
  const dir = mkdtempSync(join(root, '.teste zip '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(ext, join(dir, 'extension'), { recursive: true });
  mkdirSync(join(dir, 'scripts'));
  const cli = join(dir, 'scripts/zip-extension.mjs');
  cpSync(join(root, 'scripts/zip-extension.mjs'), cli);
  execFileSync(process.execPath, [cli, '--target=all'], { cwd: dir });
  for (const name of ['extension', 'firefox']) {
    const zip = await JSZip.loadAsync(readFileSync(join(dir, 'dist-extension', 'floatmini-' + name + '-' + version + '.zip')));
    assert.deepEqual(Object.keys(zip.files).filter(file => !zip.files[file].dir).sort(), files);
    const manifest = JSON.parse(await zip.file('manifest.json').async('string'));
    if (name === 'firefox') assert.deepEqual(manifest.background.scripts, ['background.js']);
    else assert.equal(manifest.background.service_worker, 'background.js');
  }
});
