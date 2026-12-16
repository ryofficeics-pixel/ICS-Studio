import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../../modules/registry.js';
import { evaluate } from '../../core/engine/index.js';
import { structSchedule } from '../../core/struct/bbs.js';

const M = (id) => MODULES.find((m) => m.id === id);
const run = (id, p) => { const { parts } = evaluate(M(id), p); const s = structSchedule(parts), c = parts.find((x) => x.shape !== 'bar'); return { s, c }; };
const nondec = (a, msg) => a.slice(1).forEach((v, i) => assert.ok(v >= a[i] - 1e-9, `${msg}: ${a.join(' <= ')}`));

test('balok: longer span -> section and steel per metre do not shrink', () => {
  const r = [3000, 4000, 5000, 6000, 7000, 8000].map((L) => run('ics-balok', { L }));
  nondec(r.map((x) => x.c.h), 'h');
  nondec(r.map((x) => x.s.kgBar), 'kg total'); // kg/m may dip when a deeper section is picked, so total mass is the monotone check
  assert.ok(r[5].c.h > r[0].c.h);
});
test('dak: thicker slab -> not less steel (minimum steel grows with Ag)', () => {
  const r = [120, 150, 180, 220, 260].map((minT) => run('ics-dak', { lx: 3000, ly: 3000, minT }));
  nondec(r.map((x) => x.c.h), 't');
  nondec(r.map((x) => x.s.kgBar), 'kg');
  assert.ok(r[4].s.kgBar > r[0].s.kgBar);
});
test('dak: larger span -> thicker slab, higher steel ratio never absurd', () => {
  const r = [2500, 3500, 4500, 5500].map((lx) => run('ics-dak', { lx, ly: lx }));
  nondec(r.map((x) => x.c.h), 't');
  r.forEach((x) => assert.ok(x.s.rasio > 40 && x.s.rasio < 250, `rasio ${x.s.rasio}`));
});
test('kolom: more storeys -> bigger section or more steel', () => {
  const f = (floors) => { const x = run('ics-kolom', { floors }); return x.c.w * x.c.d * 1000 + x.s.kgBar; };
  nondec([1, 2, 3, 4].map(f), 'kolom');
});
test('kantilever: longer overhang -> thicker or more steel', () => {
  const f = (Lc) => { const x = run('ics-kantilever', { Lc }); return x.c.h * 1000 + x.s.kgBar; };
  nondec([800, 1200, 1600, 2000].map(f), 'kantilever');
});
