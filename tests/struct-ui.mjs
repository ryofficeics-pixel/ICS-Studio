// UI check for structural modules on dist/ (file://): Struktur tab, section views, exports, no console errors.
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const b = await chromium.launch(), fails = [];
const ok = (c, m) => { if (!c) { fails.push(m); console.log('  FAIL', m); } };
for (const id of ['ics-sloof', 'ics-balok', 'ics-kolom', 'ics-ringbalok', 'ics-dak', 'ics-kantilever']) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(pathToFileURL(join(root, 'dist', id, 'index.html')).href);
  await p.waitForSelector('.tabs button');
  await p.click('.tabs button[data-pane="paneT"]');
  const t = await p.evaluate(() => ({ tables: document.querySelectorAll('#paneT table').length, rows: document.querySelectorAll('#paneT tbody tr').length, vis: document.getElementById('paneT').classList.contains('show') }));
  ok(t.vis && t.tables === 3 && t.rows > 5, `${id} Struktur tab ${JSON.stringify(t)}`);
  await p.click('.tabs button[data-pane="pane2d"]');
  for (const v of ['sectMid', 'sectEnd']) {
    await p.click(`[data-view="${v}"]`);
    const s = await p.evaluate(() => ({ callouts: document.querySelectorAll('.elev [data-callout]').length, dims: document.querySelectorAll('.elev [data-dim]').length }));
    ok(s.callouts >= 2 && s.dims >= 1, `${id} ${v} ${JSON.stringify(s)}`);
  }
  await p.click('[data-view="front"]');
  ok(await p.evaluate(() => document.querySelectorAll('.elev polyline[data-bar]').length > 0), `${id} bars drawn in front view`);
  await p.screenshot({ path: process.env.SHOT_DIR ? join(process.env.SHOT_DIR, `${id}.png`) : undefined });
  ok(errs.length === 0, `${id} console errors: ${errs.join('|')}`);
  await p.close();
  console.log(id, 'done');
}
await b.close();
console.log(fails.length ? `STRUCT UI FAILED (${fails.length})` : 'STRUCT UI OK');
process.exit(fails.length ? 1 : 0);
