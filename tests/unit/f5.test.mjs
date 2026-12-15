import test from 'node:test';
import assert from 'node:assert/strict';
import gorden from '../../modules/ics-gorden/index.js';
import pendant from '../../modules/ics-pendant/index.js';
import kamar from '../../modules/ics-kamar/index.js';
import ruang from '../../modules/ics-ruang/index.js';
import ui from '../../modules/ics-ui/index.js';
import { MODULES } from '../../modules/registry.js';
import { sanitize } from '../../core/schema/params.js';
import { bounds } from '../../core/geometry/parts.js';

const gen = (m, o = {}) => m.generate(sanitize(m.schema, o));

test('Gorden: fold count follows pitch; fabric spans the rail width', () => {
  const a = gen(gorden, { w: 2400, pitch: 150, panels: 1 }).filter((p) => p.name === 'Kain gorden').length;
  const b = gen(gorden, { w: 2400, pitch: 300, panels: 1 }).filter((p) => p.name === 'Kain gorden').length;
  assert.equal(a, 32); assert.equal(b, 16);
  const bb = bounds(gen(gorden, { panels: 2 }).filter((p) => p.group === 'Kain'));
  assert.ok(Math.abs(bb.size[0] - 2400) < 10, `${bb.size[0]}`);
});

test('Pendant: stagger lowers later lamps; drop sets the lowest point', () => {
  const p = sanitize(pendant.schema, { count: 3, stag: 200, drop: 1000, ceil: 3000, sh: 250 });
  const low = Math.min(...pendant.generate(p).filter((q) => q.name === 'Tudung').map((q) => q.pos[1] - q.h / 2));
  assert.ok(Math.abs(low - (3000 - 20 - (1000 + 400) - 250)) < 0.01, `${low}`);
});

test('Kamar: opening holes leave wall pieces; small room drops the wardrobe', () => {
  const big = gen(kamar, { w: 4200, d: 4800, bed: 1800 }), small = gen(kamar, { w: 3000, d: 3000, bed: 1600 });
  assert.ok(big.some((q) => q.group === 'Lemari'));
  assert.ok(!small.some((q) => q.group === 'Lemari'));
  assert.ok(big.filter((q) => q.group === 'Dinding kanan').length >= 6);
});

test('Ruang: items stay inside the room; oversize item is skipped', () => {
  const p = sanitize(ruang.schema, { w: 5000, d: 4500, x1: 6000, z1: 6000 });
  const items = ruang.generate(p).filter((q) => q.id.startsWith('Item 2'));
  const b = bounds(items);
  assert.ok(b.max[0] <= 2500 + 0.01 && b.max[2] <= 2250 + 0.01);
  const tiny = ruang.generate(sanitize(ruang.schema, { w: 2000, d: 2000, k0: 'ics-dapur' }));
  assert.ok(!tiny.some((q) => q.id.startsWith('Item 1')));
  assert.ok(ruang.info(sanitize(ruang.schema, { w: 2000, d: 2000, k0: 'ics-dapur' })).some((i) => i.ok === false));
});

test('Registry: all 37 modules, unique ids/codes, ICS- names, UI is a page', () => {
  assert.equal(MODULES.length, 37);
  assert.equal(new Set(MODULES.map((m) => m.id)).size, 37);
  assert.equal(new Set(MODULES.map((m) => m.code)).size, 37);
  assert.ok(MODULES.every((m) => /^ICS-/.test(m.name) && m.icon && m.description));
  assert.equal(ui.kind, 'page');
  assert.ok(!MODULES.some((m) => /^Atur/i.test(m.name)));
});
