import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { Builder, bounds, corners, findOverlaps, validateParts } from '../../core/geometry/parts.js';
import { sanitize, defaults, num, sel, bool, group } from '../../core/schema/params.js';
import { buildSchedule, scheduleTable, toCSV } from '../../core/schedule/schedule.js';
import * as XLSX from 'xlsx';
import { buildPDF } from '../../core/export/pdf.js';
import { DEFAULT_PRICES } from '../../core/schema/prices.js';
import { History } from '../../core/state/state.js';
import { viewSVG, sheetSVG } from '../../core/elevation/elevation.js';
import { rabExport } from '../../core/export/rab.js';

const schema = { groups: [group('a', 'A', [num('n', 'N', 6, 0, 10, 2), sel('s', 'S', 'x', [['x', 'X'], ['y', 'Y']]), bool('b', 'B', true)])] };

test('sanitize clamps, snaps to step, drops junk', () => {
  assert.deepEqual(sanitize(schema, { n: 99, s: 'zz', b: 0, junk: 1 }), { n: 10, s: 'x', b: false });
  assert.equal(sanitize(schema, { n: 3.1 }).n, 4);
  assert.equal(sanitize(schema, { n: 'abc' }).n, 6);
  assert.deepEqual(defaults(schema), { n: 6, s: 'x', b: true });
});

test('Builder: extents, ids, rejects bad size', () => {
  const b = new Builder();
  b.box('A', 'g', 'mdf', [0, 100], [0, 50], [0, 20]);
  b.box('A', 'g', 'mdf', [100, 200], [0, 50], [0, 20]);
  assert.deepEqual(b.parts[0].pos, [50, 25, 10]);
  assert.notEqual(b.parts[0].id, b.parts[1].id);
  assert.throws(() => b.box('Z', 'g', 'mdf', [0, 0], [0, 1], [0, 1]));
  assert.deepEqual(validateParts(b.parts), []);
});

test('corners/bounds respect rotation', () => {
  const b = new Builder();
  b.rot('R', 'g', 'kayu', 100, 10, 10, [0, 0, 0], [0, 0, 90]);
  const bb = bounds(b.parts);
  assert.ok(Math.abs(bb.size[0] - 10) < 1e-6 && Math.abs(bb.size[1] - 100) < 1e-6);
  assert.equal(corners(b.parts[0]).length, 8);
});

test('merge yaw 90 moves x to -z and keeps parts valid', () => {
  const src = new Builder();
  src.box('P', 'g', 'mdf', [90, 110], [0, 10], [-5, 5]);
  const b = new Builder();
  b.merge(src.parts, 'm', [0, 0, 0], 90);
  assert.ok(Math.abs(b.parts[0].pos[2] + 100) < 1e-6 && Math.abs(b.parts[0].pos[0]) < 1e-6);
  const bb = bounds(b.parts);
  assert.ok(Math.abs(bb.size[0] - 10) < 1e-3 && Math.abs(bb.size[2] - 20) < 1e-3);
});

test('findOverlaps detects penetration, ignores touching', () => {
  const b = new Builder();
  b.box('A', 'g', 'mdf', [0, 100], [0, 100], [0, 100]);
  b.box('B', 'g', 'mdf', [100, 200], [0, 100], [0, 100]);
  assert.equal(findOverlaps(b.parts).length, 0);
  b.box('C', 'g', 'mdf', [50, 150], [0, 100], [0, 100]);
  assert.equal(findOverlaps(b.parts).length, 2);
});

test('schedule merges identical parts and totals add up', () => {
  const b = new Builder();
  for (let i = 0; i < 3; i++) b.box('Rak', 'g', 'mdf', [i * 1000, i * 1000 + 800], [0, 18], [0, 400]);
  b.box('Handle', 'g', 'hardware', [0, 10], [0, 100], [0, 10]);
  const s = buildSchedule(b.parts);
  assert.equal(s.rows.length, 2);
  assert.equal(s.rows[0].qty, 3);
  assert.deepEqual(s.rows[0].dims, [800, 400, 18]);
  assert.ok(Math.abs(s.rows[0].area - 3 * 0.32) < 1e-9);
  assert.equal(s.totals.qty, 4);
  assert.equal(s.rows[1].area, 0);
});

test('CSV quoting', () => {
  const csv = toCSV([['a', 'b,c', 'd"e']]);
  assert.ok(csv.includes('a,"b,c","d""e"'));
});

test('XLSX (SheetJS) roundtrips the schedule table', () => {
  const t = [['Nama', 'Qty'], ['Rak <1>', 3.5]];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t), 'Schedule');
  const back = XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array' });
  assert.deepEqual(XLSX.utils.sheet_to_json(back.Sheets.Schedule, { header: 1 }), t);
});

test('RAB rows follow Estimator rab.js shape and hargaDefault keys', () => {
  const b = new Builder();
  b.box('Rak', 'g', 'mdf', [0, 2440], [0, 18], [0, 1220]);
  b.box('Kaca', 'g', 'kaca', [0, 1000], [0, 5], [0, 1000]);
  b.box('Kain', 'g', 'kain', [0, 1000], [0, 5], [0, 1000]);
  const r = rabExport({ name: 'ICS-X', code: 'X' }, {}, b.parts, { now: 't' });
  for (const row of r.rows) for (const k of ['no', 'uraian', 'satuan', 'volume', 'harga', 'jumlah', 'tipe', 'note']) assert.ok(k in row, k);
  const mdf = r.rows.find((x) => x.material === 'mdf'), kaca = r.rows.find((x) => x.material === 'kaca'), kain = r.rows.find((x) => x.material === 'kain');
  assert.deepEqual([mdf.satuan, mdf.volume, mdf.hargaKey, mdf.harga, mdf.jumlah], ['lembar', 1, 'triplek', 120000, 120000]);
  assert.deepEqual([kaca.satuan, kaca.volume, kaca.harga, kaca.jumlah], ['m²', 1, 180000, 180000]);
  assert.deepEqual([kain.hargaKey, kain.harga], [null, 0]);
  assert.equal(r.total, 300000);
  assert.ok(Object.keys(DEFAULT_PRICES).length >= 10);
});

test('PDF builds (drawing page + schedule page)', () => {
  const b = new Builder();
  b.box('A', 'g', 'mdf', [0, 100], [0, 100], [0, 100]);
  b.rot('B', 'g', 'kayu', 200, 10, 10, [0, 150, 0], [0, 0, 30]);
  const doc = buildPDF({ name: 'ICS-X' }, b.parts, buildSchedule(b.parts));
  assert.equal(doc.getNumberOfPages(), 2);
  assert.ok(doc.output('arraybuffer').byteLength > 1000);
});

test('History undo/redo and dedupe', () => {
  const h = new History({ a: 1 });
  h.push({ a: 2 }); h.push({ a: 2 }); h.push({ a: 3 });
  assert.equal(h.undo().a, 2); assert.equal(h.undo().a, 1); assert.equal(h.canUndo, false);
  assert.equal(h.redo().a, 2);
  h.push({ a: 9 });
  assert.equal(h.canRedo, false);
});

test('2D views render polygons for every part', () => {
  const b = new Builder();
  b.box('A', 'g', 'mdf', [0, 100], [0, 100], [0, 100]);
  b.rot('B', 'g', 'kayu', 200, 10, 10, [0, 150, 0], [0, 0, 30]);
  for (const v of ['front', 'side', 'top']) assert.equal((viewSVG(b.parts, v).match(/<polygon/g) || []).length, 2);
  assert.ok(sheetSVG(b.parts, 'T').includes('<svg'));
});

test('member: end-face centres land on a and b for any direction', () => {
  for (const [a, b] of [[[0, 0, 0], [0, 100, 100]], [[10, 20, 30], [-400, 200, 50]], [[0, 0, 0], [0, 500, 0]], [[5, 5, 5], [900, 5, 5]]]) {
    const bd = new Builder();
    bd.member('M', 'g', 'rangka', a, b, 2, 2);
    const q = bd.parts[0], c = corners(q);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    assert.ok(Math.abs(q.d - len) < 0.01);
    const mn = [0, 1, 2].map((i) => Math.min(...c.map((v) => v[i]))), mx = [0, 1, 2].map((i) => Math.max(...c.map((v) => v[i])));
    for (let i = 0; i < 3; i++) { assert.ok(Math.abs(mn[i] - (Math.min(a[i], b[i]) - 2)) < 3 && Math.abs(mx[i] - (Math.max(a[i], b[i]) + 2)) < 3, `axis ${i}`); }
  }
});

import { nestSheets } from '../../core/schedule/nesting.js';
test('nesting: pieces fit sheets, utilisation <= 1, oversize flagged, non-board ignored', () => {
  const b = new Builder();
  for (let i = 0; i < 6; i++) b.box('P', 'g', 'mdf', [0, 800], [0, 18], [0, 600]);
  b.box('Besar', 'g', 'mdf', [0, 3000], [0, 18], [0, 600]);
  b.box('K', 'g', 'kayu', [0, 800], [0, 18], [0, 600]);
  const r = nestSheets(b.parts);
  assert.equal(r.length, 1);
  assert.equal(r[0].pieces, 6); assert.equal(r[0].oversize, 1);
  // 6 pieces of 803x603: 3 per row along 2440, 2 rows across 1220 -> exactly 1 sheet
  assert.equal(r[0].sheets, 1);
  assert.ok(r[0].utilization > 0.3 && r[0].utilization <= 1);
  for (let i = 0; i < 6; i++) b.box('P', 'g', 'mdf', [0, 800], [0, 18], [0, 600]);
  assert.equal(nestSheets(b.parts)[0].sheets, 2);
});

test('library: save/list/get/remove per module, rejects empty name', async () => {
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
  const { library } = await import('../../core/state/state.js');
  assert.equal(library.save('ics-x', '  ', { a: 1 }), false);
  assert.equal(library.save('ics-x', 'Dapur A', { a: 1 }), true);
  library.save('ics-x', 'Dapur B', { a: 2 });
  library.save('ics-y', 'Lain', { a: 3 });
  assert.deepEqual(library.list('ics-x'), ['Dapur A', 'Dapur B']);
  assert.deepEqual(library.get('ics-x', 'Dapur B'), { a: 2 });
  library.remove('ics-x', 'Dapur A');
  assert.deepEqual(library.list('ics-x'), ['Dapur B']);
  assert.equal(library.get('ics-x', 'tidak ada'), null);
  delete globalThis.localStorage;
});
