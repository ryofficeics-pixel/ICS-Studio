import test from 'node:test';
import assert from 'node:assert/strict';
import atap from '../../modules/ics-atap/index.js';
import naik from '../../modules/ics-naik/index.js';
import { sanitize } from '../../core/schema/params.js';
import { bounds } from '../../core/geometry/parts.js';

const gen = (m, o = {}) => m.generate(sanitize(m.schema, o));

test('Atap pelana: ridge height = wall + plate + chord + (B/2)tan(pitch)', () => {
  const p = sanitize(atap.schema, { type: 'pelana', B: 6000, pitch: 30, wallH: 3000 });
  const ridgeTop = Math.max(...gen(atap, p).filter((q) => q.name === 'Balok nok').map((q) => q.pos[1] + q.h / 2));
  const expect = 3000 + 150 + 100 + 3000 * Math.tan(Math.PI / 6) + 50 + 80;
  assert.ok(Math.abs(ridgeTop - expect) < 1, `${ridgeTop} vs ${expect}`);
});

test('Atap limas: 4 hip members, ridge shortens to (L-B); L<B behaves as square', () => {
  const parts = gen(atap, { type: 'limas', L: 12000, B: 7000 });
  assert.equal(parts.filter((q) => q.name === 'Jurai').length, 4);
  assert.ok(Math.abs(parts.find((q) => q.name === 'Balok nok').w - 5000) < 1);
  const sq = gen(atap, { type: 'limas', L: 3000, B: 6000 });
  assert.ok(!sq.some((q) => q.name === 'Balok nok'));
});

test('Atap: usuk count follows spacing; steel option swaps material', () => {
  const a = gen(atap, { us: 400 }).filter((q) => q.name === 'Usuk').length, b = gen(atap, { us: 900 }).filter((q) => q.name === 'Usuk').length;
  assert.ok(a > b);
  assert.ok(gen(atap, { mat: 'baja' }).filter((q) => q.group === 'Usuk').every((q) => q.material === 'bajaringan'));
});

test('Naik: n risers x riser height = floor height; treads = n-1', () => {
  const p = sanitize(naik.schema, { H: 3000, rt: 175 });
  const parts = naik.generate(p), n = Math.round(3000 / 175);
  assert.equal(parts.filter((q) => q.name === 'Riser').length, n);
  assert.equal(parts.filter((q) => q.name === 'Injakan').length, n - 1);
  const top = Math.max(...parts.filter((q) => q.name === 'Lantai atas').map((q) => q.pos[1] + q.h / 2));
  assert.ok(Math.abs(top - 3000) < 0.01);
});

test('Naik: comfort rule 2R+G flags a steep stair', () => {
  const ok = naik.info(sanitize(naik.schema, { H: 3000, rt: 175, g: 270 })).find((i) => i.label.startsWith('Rumus'));
  const bad = naik.info(sanitize(naik.schema, { H: 3000, rt: 200, g: 320 })).find((i) => i.label.startsWith('Rumus'));
  assert.equal(ok.ok, true);
  assert.equal(bad.ok, false);
});

test('Naik L: landing at half height, second flight ends at full height', () => {
  const parts = gen(naik, { type: 'L', H: 3200 });
  const b = bounds(parts);
  assert.ok(Math.abs(Math.max(...parts.filter((q) => q.name === 'Lantai atas').map((q) => q.pos[1] + q.h / 2)) - 3200) < 0.01);
  const land = parts.find((q) => q.name === 'Bordes');
  assert.ok(Math.abs(land.pos[1] + land.h / 2 - 1600) < 0.01, `landing top ${land.pos[1] + land.h / 2}`);
  assert.ok(b.size[0] > 2500);
});
