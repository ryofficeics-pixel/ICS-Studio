import test from 'node:test';
import assert from 'node:assert/strict';
import tidur from '../../modules/ics-tidur/index.js';
import duduk from '../../modules/ics-duduk/index.js';
import dapur from '../../modules/ics-dapur/index.js';
import island from '../../modules/ics-island/index.js';
import tub from '../../modules/ics-tub/index.js';
import meja from '../../modules/ics-meja/index.js';
import { sanitize } from '../../core/schema/params.js';
import { bounds } from '../../core/geometry/parts.js';

const gen = (m, o = {}) => m.generate(sanitize(m.schema, o));

test('Tidur: mattress equals requested size; pillows limited by width', () => {
  const k = gen(tidur, { w: 1600, l: 2000, pillows: 4 }).find((p) => p.name === 'Kasur');
  assert.deepEqual([k.w, k.d], [1600, 2000]);
  assert.equal(gen(tidur, { w: 900, pillows: 4 }).filter((p) => p.name === 'Bantal').length, 1);
});

test('Duduk: seat count and total width follow params', () => {
  const parts = gen(duduk, { seats: 3, sw: 650, aw: 150 });
  assert.equal(parts.filter((p) => p.name === 'Dudukan').length, 3);
  assert.ok(Math.abs(bounds(parts).size[0] - (3 * 650 + 300)) < 0.01);
});

test('Dapur L: wing is rotated 90deg and reaches len2 past the main run', () => {
  const parts = gen(dapur, { layout: 'L', len1: 3000, len2: 2000, d: 600 });
  assert.ok(parts.some((p) => p.group.startsWith('Sayap')));
  assert.ok(Math.abs(bounds(parts).max[2] - (300 + 2000)) < 15);
});

test('Island: stools capped by length; cabinet faces -z', () => {
  const p = gen(island, { w: 1000, stools: 6 });
  assert.equal(p.filter((q) => q.name === 'Dudukan bangku').length, 2);
  const handles = gen(island, { drawers: 2, doors: true }).filter((q) => q.name === 'Handle');
  assert.ok(handles.length > 0 && handles.every((h) => h.pos[2] < 0));
});

test('Tub: round ring has 16 wall segments; rect has 4', () => {
  assert.equal(gen(tub, { shape: 'round' }).filter((p) => p.name === 'Dinding').length, 16);
  assert.equal(gen(tub, { shape: 'rect' }).filter((p) => /Dinding/.test(p.name)).length, 4);
});

test('Meja: round pedestal has 2 cylinders under the top', () => {
  const p = gen(meja, { shape: 'round', legs: 'pedestal' });
  assert.equal(p.filter((q) => q.shape === 'cyl').length, 3);
});
