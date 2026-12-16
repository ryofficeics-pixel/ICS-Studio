import test from 'node:test';
import assert from 'node:assert/strict';
import { bentLength, arcPath, bar, stirrupPts, plane } from '../../core/struct/rebar.js';

test('straight and single 90 deg bend length', () => {
  assert.equal(bentLength([[0, 0, 0], [100, 0, 0]], 20), 100);
  const r = 20, L = bentLength([[0, 0, 0], [100, 0, 0], [100, 100, 0]], r);
  assert.ok(Math.abs(L - (200 - 2 * r + (Math.PI / 2) * r)) < 1e-9);
});
test('bend that does not fit throws', () => { assert.throws(() => bentLength([[0, 0, 0], [10, 0, 0], [10, 100, 0]], 20), /does not fit/); });
test('stirrup 200x300, cover 40, O8: cut length ~770 mm (hand calc)', () => {
  const Wc = 200 - 80 - 8, Hc = 300 - 80 - 8;
  const b = bar(stirrupPts(Wc, Hc, 8).map(([u, v]) => plane('x', 0)([u, v])), 8, { kind: 'stirrup' });
  assert.ok(Math.abs(b.len - 770) < 1, String(b.len));
});
test('arc path keeps ends and stays within the polyline hull (no overshoot)', () => {
  const pts = [[0, 0, 0], [100, 0, 0], [100, 100, 0]], p = arcPath(pts, 20);
  assert.deepEqual(p[0], [0, 0, 0]); assert.deepEqual(p[p.length - 1], [100, 100, 0]);
  for (const q of p) { assert.ok(q[0] <= 100.01 && q[1] >= -0.01 && q[1] <= 100.01 && q[0] >= -0.01, JSON.stringify(q)); }
  assert.ok(p.length > 4);
});
test('plane maps section coords', () => { assert.deepEqual(plane('x', 5)([2, 3]), [5, 3, 2]); assert.deepEqual(plane('y', 5)([2, 3]), [2, 5, 3]); assert.deepEqual(plane('z', 5)([2, 3]), [2, 3, 5]); });
