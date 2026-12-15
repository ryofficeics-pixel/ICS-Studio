import test from 'node:test';
import assert from 'node:assert/strict';
import { toMesh, toOBJ, toDXF } from '../../core/export/cad.js';
import { project, sheetSVG, SHEETS } from '../../core/elevation/elevation.js';
import { MODULES } from '../../modules/registry.js';
import { evaluate } from '../../core/engine/index.js';

const box = { id: 'b', name: 'B', group: 'Rak', w: 100, h: 200, d: 300, pos: [10, 20, 30], rot: [0, 0, 0], material: 'mdf', qty: 1 };
const cyl = { ...box, id: 'c', shape: 'cyl', group: 'Rel', w: 50, d: 50, h: 400 };

test('box faces wind outward and use Z-up axes', () => {
  const [o] = toMesh([box]);
  assert.equal(o.faces.length, 6);
  const c = o.verts.reduce((s, v) => s.map((q, i) => q + v[i] / 8), [0, 0, 0]);
  assert.deepEqual(c.map(Math.round), [10, -30, 20]);
  for (const f of o.faces) {
    const [a, b, d] = f.map((i) => o.verts[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    assert.ok(n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) + n[2] * (a[2] - c[2]) > 0);
  }
});
test('OBJ indices valid; DXF 3DFACE count = triangulated faces', () => {
  const parts = [box, cyl];
  const obj = toOBJ(parts).split('\n');
  const nv = obj.filter((l) => l.startsWith('v ')).length;
  assert.equal(nv, 8 + 32);
  for (const l of obj.filter((l) => l.startsWith('f '))) for (const i of l.slice(2).split(' ')) assert.ok(+i >= 1 && +i <= nv);
  const tris = 6 * 2 + (2 * (16 - 2) + 16 * 2);
  assert.equal(toDXF(parts).split('\n').filter((l) => l === '3DFACE').length, tris);
  assert.ok(toDXF(parts).trimEnd().endsWith('EOF'));
});
test('every module exports a non-empty mesh', () => {
  for (const m of MODULES.filter((x) => x.kind !== 'page')) {
    const { parts } = evaluate(m, {});
    assert.ok(toDXF(parts).includes('3DFACE'), m.id);
    assert.ok(toOBJ(parts).includes('\nf '), m.id);
  }
});
test('iso/axon projection: bounded, vertical edges stay vertical', () => {
  for (const v of ['iso', 'axon']) {
    const { box: bx, items } = project([box], v);
    assert.ok(bx.x1 > bx.x0 && bx.y1 > bx.y0);
    assert.equal(items.length, 1);
  }
  const a = project([{ ...box, pos: [0, 0, 0] }], 'axon').box;
  assert.ok(Math.abs(a.x1 - a.x0 - (100 + 300) * Math.SQRT1_2) < 1e-6);
  assert.ok(sheetSVG([box], 'T', SHEETS.iso.views).includes('data-view="iso"'));
});

test('DXF 2D: closed outlines per part, views side by side, Y-up', async () => {
  const { toDXF2D } = await import('../../core/export/cad.js');
  const d = toDXF2D([box], ['front', 'top'], 'T').split('\n');
  assert.equal(d.filter((l) => l === 'LINE').length, 8); // quad silhouette in each view
  assert.equal(d.filter((l) => l === 'TEXT').length, 2);
  const f = toDXF2D([{ ...box, pos: [0, 100, 0] }], ['front']);
  const y = [...f.matchAll(/LINE\n8\n\w+\n10\n\S+\n20\n(\S+)\n30\n0\n11\n\S+\n21\n(\S+)\n/g)].flatMap((m) => [+m[1], +m[2]]);
  assert.equal(Math.min(...y), 0); // base at Y=0
  assert.equal(Math.max(...y), 200); // Y-up
});
