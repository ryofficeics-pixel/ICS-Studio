// Builds dist/<id>/index.html (self-contained IIFE, works from file://) for every module + dist/hub/index.html.
import { build } from 'esbuild';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODULES } from './modules/registry.js';
import { VERSION } from './core/version.js';

const root = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(root, 'core/ui/ui.css'), 'utf8');
const only = process.argv[2];
const esc = (s) => s.replace(/<\/script/gi, '<\\/script');

async function bundle(contents) {
  const r = await build({ stdin: { contents, resolveDir: root, loader: 'js' }, bundle: true, format: 'iife', minify: true, write: false, platform: 'browser', target: 'es2020', legalComments: 'none', logLevel: 'error' });
  return r.outputFiles[0].text;
}
const page = (title, body, js = '') => `<!DOCTYPE html>\n<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${css}</style></head><body>${body}${js ? `<script>${esc(js)}</script>` : ''}</body></html>`;
const out = (id, html) => { mkdirSync(join(root, 'dist', id), { recursive: true }); writeFileSync(join(root, 'dist', id, 'index.html'), html); };

for (const m of MODULES) {
  if (only && only !== m.id) continue;
  const js = await bundle(`import mod from './modules/${m.id}/index.js'; import { mount } from './core/ui/app.js'; mount(mod);`);
  out(m.id, page(`${m.name} · ICS Studio v${VERSION}`, '', js));
  console.log(`dist/${m.id}/index.html  ${(js.length / 1024).toFixed(0)} KB`);
}

if (!only || only === 'hub') {
  const cards = MODULES.map((m) => `<a class="card" href="../${m.id}/index.html"><svg viewBox="0 0 24 24" aria-hidden="true">${m.icon}</svg><h3>${m.name}</h3><p>${m.description}</p><span class="ph">${m.phase}</span></a>`).join('');
  const tpl = readFileSync(join(root, 'hub/index.html'), 'utf8');
  out('hub', tpl.replace('{{CSS}}', css).replace('{{CARDS}}', cards).replace(/\{\{VERSION\}\}/g, VERSION));
  console.log('dist/hub/index.html');
}
