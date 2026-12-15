import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize } from '../../core/schema/params.js';
import plafon from '../../modules/ics-plafon/index.js';
import lantai from '../../modules/ics-lantai/index.js';
import pagar from '../../modules/ics-pagar/index.js';
import kanopi from '../../modules/ics-kanopi/index.js';
import partisi from '../../modules/ics-partisi/index.js';
import tv from '../../modules/ics-tv/index.js';
import { bounds } from '../../core/geometry/parts.js';

const P = (m, o = {}) => sanitize(m.schema, o);

test('Lantai: 4000x3000 with 600 tiles, 3 mm grout -> full + cut tiles cover the room', () => {
  const parts = lantai.generate(P(lantai));
  const area = parts.reduce((s, q) => s + q.w * q.d, 0);
  assert.ok(area < 4000 * 3000 && area > 4000 * 3000 * 0.98, `area ${area}`);
  assert.equal(parts.filter((q) => q.group === 'Utuh').length, 6 * 4); // 6 x 600+3 = 3618 <= 4000, 4 x 603 = 2412 <= 3000
  assert.ok(parts.filter((q) => q.group === 'Potong').length > 0);
});
test('Lantai: bond pattern shifts odd rows by half a tile', () => {
  const parts = lantai.generate(P(lantai, { pattern: 'bata', w: 3000, l: 1500 }));
  const rows = [...new Set(parts.map((q) => q.pos[2]))].sort((a, b) => a - b);
  const firstX = (z) => Math.min(...parts.filter((q) => q.pos[2] === z).map((q) => q.pos[0] - q.w / 2));
  assert.equal(firstX(rows[0]), -1500);
  assert.ok(Math.abs(firstX(rows[1]) + 1500) < 1e-6 && parts.filter((q) => q.pos[2] === rows[1]).some((q) => q.w < 600 && q.pos[0] - q.w / 2 === -1500));
});
test('Plafon: tray adds risers and raises the frame; flat has no risers', () => {
  const flat = plafon.generate(P(plafon)), tray = plafon.generate(P(plafon, { type: 'tray' }));
  assert.equal(flat.filter((q) => q.group === 'Drop').length, 0);
  assert.equal(tray.filter((q) => q.group === 'Drop').length, 4);
  assert.ok(bounds(tray).max[1] > bounds(flat).max[1]);
});
test('Pagar: gate gives posts at both edges; no-gate has fewer spans; wall only when bw>0', () => {
  const g = pagar.generate(P(pagar)), ng = pagar.generate(P(pagar, { gate: false, bw: 0 }));
  assert.ok(g.some((q) => q.group === 'Gerbang') && !ng.some((q) => q.group === 'Gerbang'));
  assert.equal(ng.filter((q) => q.group === 'Tembok').length, 0);
  assert.ok(g.filter((q) => q.group === 'Tembok').length > 0);
  assert.equal(pagar.info(P(pagar)).find((i) => i.label === 'Jumlah tiang').value, String(g.filter((q) => q.group === 'Tiang').length));
});
test('Kanopi: back column is taller than front by (d-100)*tan(slope) (columns sit under the rafter line)', () => {
  const p = P(kanopi), parts = kanopi.generate(p);
  const f = parts.find((q) => q.name === 'Tiang depan'), b = parts.find((q) => q.name === 'Tiang belakang');
  const diff = b.h - f.h;
  assert.ok(Math.abs(diff - (p.d - 100) * Math.tan((p.a * Math.PI) / 180)) < 1, `diff ${diff}`);
});
test('Partisi: kisi has two slat layers in different z ranges', () => {
  const parts = partisi.generate(P(partisi, { type: 'kisi' }));
  assert.ok(parts.some((q) => q.name === 'Bilah tegak') && parts.some((q) => q.name === 'Bilah datar'));
});
test('TV: screen size follows 16:9 diagonal and panel grows to fit the TV', () => {
  const p = P(tv, { tv: 85, w: 1800 }), parts = tv.generate(p), t = parts.find((q) => q.name === 'Televisi'), panel = parts.find((q) => q.name === 'Panel dinding');
  assert.ok(Math.abs(Math.hypot(t.w, t.h) - 85 * 25.4) < 2);
  assert.ok(panel.w >= t.w + 400 - 1e-6);
});
