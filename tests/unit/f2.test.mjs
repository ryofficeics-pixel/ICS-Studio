import test from 'node:test';
import assert from 'node:assert/strict';
import bukaan from '../../modules/ics-bukaan/index.js';
import wall from '../../modules/ics-wall/index.js';
import { defaults, sanitize } from '../../core/schema/params.js';
import { bounds } from '../../core/geometry/parts.js';

test('Bukaan: opening angle swings leaf out by ~ leaf width * sin(angle)', () => {
  const base = sanitize(bukaan.schema, { wall: false, angle: 0 });
  const open = sanitize(bukaan.schema, { wall: false, angle: 90, dir: 'out' });
  const z0 = bounds(bukaan.generate(base)).max[2], z1 = bounds(bukaan.generate(open)).max[2];
  assert.ok(z1 - z0 > 800, `swing ${z1 - z0}`);
  const inn = bounds(bukaan.generate(sanitize(bukaan.schema, { wall: false, angle: 90, dir: 'in' })));
  assert.ok(inn.min[2] < -800);
});

test('Bukaan: double leaf = 2 stile pairs, window has sill', () => {
  const d = bukaan.generate(sanitize(bukaan.schema, { leaves: 'double' }));
  assert.equal(d.filter((p) => p.name === 'Stile').length, 4);
  const w = bukaan.generate(sanitize(bukaan.schema, { type: 'jendela' }));
  assert.ok(w.some((p) => p.name === 'Kusen bawah'));
  assert.ok(!d.some((p) => p.name === 'Kusen bawah'));
});

test('Wall: modules tile the full width', () => {
  const p = sanitize(wall.schema, { style: 'datar', w: 3000, mod: 600, gap: 5 });
  const panels = wall.generate(p).filter((q) => q.name === 'Panel modul');
  const sum = panels.reduce((s, q) => s + q.w, 0) + (panels.length - 1) * 5;
  assert.ok(Math.abs(sum - 3000) < 0.1 * panels.length, `${sum}`);
});
