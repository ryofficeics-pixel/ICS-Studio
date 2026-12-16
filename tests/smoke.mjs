// Headless browser smoke test over dist/ builds via file://. Usage: node tests/smoke.mjs [moduleId...]
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { MODULES } from '../modules/registry.js';
import { allParams, defaults } from '../core/schema/params.js';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.error('SKIP: playwright not available'); process.exit(2); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const want = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let fail = 0;
const ok = (c, msg) => { if (!c) { fail++; console.log(`  FAIL ${msg}`); } };

// Hub: one card per module, every link resolves to a built file.
if (!want.length) {
  const page = await (await browser.newContext()).newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(pathToFileURL(join(root, 'dist', 'hub', 'index.html')).href);
  console.log('Hub');
  const hrefs = await page.$$eval('a.card', (as) => as.map((a) => a.getAttribute('href')));
  ok(hrefs.length === MODULES.length, `hub cards ${hrefs.length} != ${MODULES.length}`);
  ok(hrefs.every((h) => existsSync(join(root, 'dist', 'hub', h))), 'hub links resolve');
  ok(errs.length === 0, `hub errors: ${errs}`);
  await page.close();
}

for (const m of MODULES.filter((x) => !want.length || want.includes(x.id))) {
  const file = join(root, 'dist', m.id, 'index.html');
  if (!existsSync(file)) { fail++; console.log(`FAIL ${m.id}: dist missing`); continue; }
  const page = await (await browser.newContext({ acceptDownloads: true, viewport: { width: 1300, height: 800 } })).newPage();
  const errs = [];
  page.on('console', (c) => c.type() === 'error' && errs.push(c.text()));
  page.on('pageerror', (e) => errs.push(String(e)));
  const net = [];
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  await page.goto(pathToFileURL(file).href);
  console.log(`${m.name}`);
  if (m.kind === 'page') {
    ok(await page.locator('h1').count() > 0, 'ui page heading');
    ok(errs.length === 0, `console errors: ${errs.join(' | ')}`);
    await page.close();
    continue;
  }
  await page.waitForFunction(() => window.ICS?.studio?.parts?.length > 0);
  const snap = () => page.evaluate(() => {
    const s = window.ICS.studio;
    return { parts: s.parts.length, mesh: s.vp.stats().total, polys: document.querySelectorAll('.elev polygon[data-part], .elev polyline[data-bar]').length, rows: document.querySelectorAll('.sched tbody tr').length, qty: s.schedule.totals.qty, area: s.schedule.totals.area, sig: JSON.stringify(s.parts.map((p) => [p.w, p.h, p.d, p.pos])) };
  });
  const a = await snap();
  ok(a.parts === a.polys, `2D polygons ${a.polys} != parts ${a.parts}`);
  ok(a.parts === a.qty, `schedule qty ${a.qty} != parts ${a.parts}`);
  ok(a.mesh === a.parts || await page.evaluate(() => window.ICS.studio.vp.stub), `3D meshes ${a.mesh} != parts ${a.parts}`);
  ok(a.rows > 0, 'schedule rows');
  // drive the real panel: set each of the first numeric inputs to its max, one at a time, until the model changes
  const nums = allParams(m.schema).filter((p) => p.type === 'number');
  let changed = false;
  for (const p of nums) {
    const inp = page.locator(`#p-${p.key}`);
    await inp.fill(String(p.max));
    await inp.dispatchEvent('change');
    await page.waitForTimeout(60);
    const b = await snap();
    if (b.sig !== a.sig) {
      changed = true;
      ok(b.parts === b.polys && b.parts === b.qty, `after ${p.key}: counts 2D ${b.polys} sched ${b.qty} parts ${b.parts}`);
      ok(b.mesh === b.parts || await page.evaluate(() => window.ICS.studio.vp.stub), `after ${p.key}: 3D ${b.mesh} != ${b.parts}`);
      break;
    }
  }
  ok(changed, 'parameter change updates model');
  // undo restores
  await page.locator('header button', { hasText: 'Urung' }).click();
  await page.waitForTimeout(60);
  ok((await snap()).sig === a.sig, 'undo restores');
  // local save: named design stays in this browser, reload restores
  page.once('dialog', (d) => d.accept('Uji lokal'));
  await page.getByRole('button', { name: 'Simpan di perangkat' }).click();
  await page.waitForTimeout(80);
  ok(await page.evaluate(() => [...document.querySelectorAll('header select option')].some((o) => o.value === 'Uji lokal')), 'local save listed');
  const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith('.library')).length);
  ok(stored === 1, 'library key in localStorage');
  // exports
  const want = (label) => (label.includes('2D (SVG)') ? /-2d\.svg$/ : label.includes('DXF 2D') ? /-2d\.dxf$/ : label.includes('DXF 3D') ? /(?<!-2d)\.dxf$/ : label.includes('DAE') ? /\.dae$/ : label.includes('OBJ') ? /\.obj$/ : label.includes('PDF') ? /\.pdf$/ : label.includes('CSV') ? /\.csv$/ : label.includes('XLSX') ? /\.xlsx$/ : /rab\.json$/);
  const dl = async (label) => { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60000, predicate: (d) => want(label).test(d.suggestedFilename()) }).catch(async (e) => { throw new Error(`${label}: no download; page says: ${await page.evaluate(() => document.body.innerText.match(/gagal[^\\n]*/i)?.[0])}`); }), (async () => { await page.getByRole('button', { name: 'Ekspor' }).click(); await page.locator('.menu .pop button', { hasText: label }).click(); })()]); const p = await d.path(); await page.waitForTimeout(800); /* Chromium throttles rapid automatic downloads */ return { name: d.suggestedFilename(), buf: readFileSync(p) }; };
  const csv = await dl('Schedule (CSV)'); ok(csv.buf.toString().includes('TOTAL'), 'csv');
  const xl = await dl('Schedule (XLSX)'); ok(xl.buf[0] === 0x50 && xl.buf[1] === 0x4b, 'xlsx zip');
  const svg = await dl('Gambar 2D (SVG)'); ok(svg.buf.toString().includes('<svg'), 'svg');
  const rab = await dl('RAB-export'); const rj = JSON.parse(rab.buf.toString()); ok(rj.format === 'ICS-RAB' && rj.rows.length > 0, 'rab json');
  const dae = await dl('SketchUp (DAE'); ok(dae.name.endsWith('.dae') && dae.buf.toString().includes('<COLLADA') && dae.buf.toString().includes('Z_UP'), 'dae');
  const obj = await dl('SketchUp (OBJ'); ok(obj.name.endsWith('.obj') && /\nf \d+/.test(obj.buf.toString()), 'obj');
  const dxf = await dl('AutoCAD (DXF 3D'); ok(dxf.buf.toString().includes('3DFACE') && dxf.buf.toString().trimEnd().endsWith('EOF'), 'dxf');
  const dxf2 = await dl('DXF 2D'); ok(dxf2.name.endsWith('-2d.dxf') && dxf2.buf.toString().includes('\nLINE\n') && dxf2.buf.toString().trimEnd().endsWith('EOF'), 'dxf 2d');
  await page.getByRole('button', { name: 'Ekspor' }).click(); await page.selectOption('.menu .pop select', 'iso'); await page.mouse.click(5, 400);
  const svgIso = await dl('Gambar 2D (SVG)'); ok(svgIso.buf.toString().includes('data-view="iso"') && !svgIso.buf.toString().includes('data-view="front"'), 'svg iso sheet');
  await page.getByRole('button', { name: 'Ekspor' }).click(); await page.selectOption('.menu .pop select', 'axon'); await page.mouse.click(5, 400);
  const svgAx = await dl('Gambar 2D (SVG)'); ok(svgAx.buf.toString().includes('data-view="axon"'), 'svg axon sheet');
  const pdf = await dl('PDF'); ok(pdf.buf.subarray(0, 4).toString() === '%PDF', 'pdf');
  const glbOk = await page.evaluate(async () => { try { return await window.ICS.studio.glb(); } catch (e) { return String(e); } });
  ok(typeof glbOk === 'number' && glbOk > 100, `glb ${glbOk}`);
  ok(errs.length === 0, `console errors: ${errs.slice(0, 3).join(' | ')}`);
  ok(net.length === 0, `network requests (must be offline): ${net.slice(0, 3)}`);
  await page.close();
}
await browser.close();
console.log(fail ? `\nSMOKE FAILED (${fail})` : '\nSMOKE OK');
process.exit(fail ? 1 : 0);
