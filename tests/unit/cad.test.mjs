import test from 'node:test';
import assert from 'node:assert/strict';
import { toMesh, toOBJ, toDXF, toDAE } from '../../core/export/cad.js';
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

test('DXF 2D: silhouettes on module layers, dimensions on A-DIMS, Y-up, standard scale text', async () => {
  const { toDXF2D } = await import('../../core/export/cad.js');
  const d = toDXF2D([box], ['front', 'top'], 'T', 'A-FURN');
  const ents = [...d.matchAll(/0\nLINE\n8\n(\S+)\n10\n(\S+)\n20\n(\S+)\n30\n0\n11\n(\S+)\n21\n(\S+)\n/g)];
  assert.equal(ents.filter((m) => m[1] === 'A-FURN-RAK').length, 8); // quad silhouette per view
  assert.equal(ents.filter((m) => m[1] === 'A-DIMS').length, 12); // 2 dims x 3 lines x 2 views
  assert.equal((d.match(/0\nTEXT\n8\nA-TEXT/g) || []).length, 2);
  assert.ok(d.includes('\n1\nT Depan  1:5\n') || /1:\d+/.test(d));
  const y = ents.filter((m) => m[1] === 'A-FURN-RAK').flatMap((m) => [+m[3], +m[5]]);
  assert.equal(Math.min(...y), 0); assert.equal(Math.max(...y), 300); // front 200 tall, top view 300 deep
});
test('DXF 3D uses ISO-style layers (prefix-GROUP)', () => {
  assert.ok(toDXF([box], 'S-FOUND').includes('\nS-FOUND-RAK\n'));
  assert.ok(toDXF([box]).includes('\nA-FURN-RAK\n'));
});
test('DAE: well-formed counts, one geometry per material, Z-up metres', () => {
  const x = toDAE([box, cyl, { ...box, id: 'k', material: 'kaca' }]);
  assert.ok(x.includes('<up_axis>Z_UP</up_axis>') && x.includes('meter="1"'));
  assert.equal((x.match(/<geometry /g) || []).length, 2); // mdf (box+cyl) and kaca
  for (const m of x.matchAll(/<float_array id="(\S+)" count="(\d+)">([^<]*)</g)) assert.equal(m[3].trim().split(' ').length, +m[2]);
  for (const m of x.matchAll(/<polylist[^>]*count="(\d+)">.*?<vcount>([^<]*)<\/vcount><p>([^<]*)<\/p>/g)) {
    const vc = m[2].split(' ').map(Number);
    assert.equal(vc.length, +m[1]); assert.equal(vc.reduce((a, b) => a + b, 0), m[3].split(' ').length);
  }
  assert.ok(x.includes('0.35</float>')); // glass alpha
});
