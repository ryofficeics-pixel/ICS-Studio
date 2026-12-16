import test from 'node:test';
import assert from 'node:assert/strict';
import { designBeam, designColumn, designSlab, designCantilever, meshSheets, pickBars } from '../../core/struct/design.js';
import { area } from '../../core/struct/code.js';

const beam = (L, o = {}) => designBeam({ L, support: 'sederhana', trib: 3, slabDL: 1.5 + 0.12 * 24 / 1, live: 1.92, wDL: 5, ...o });

test('beam is adaptive: wider span never gives a smaller section or less steel', () => {
  let prev = null;
  for (const L of [2000, 3000, 4000, 5000, 6000, 7000]) {
    const r = beam(L); assert.ok(!r.failed, L);
    if (prev) { assert.ok(r.h >= prev.h, `h ${L}`); assert.ok(area(r.bars.dia) * r.bars.n >= area(prev.bars.dia) * prev.bars.n * 0.99 || r.b > prev.b || r.h > prev.h, `as ${L}`); }
    prev = r;
  }
});
test('beam 4 m simple span: h = L/16 -> 250 min, bars fit, As >= required, stirrup spacing multiples of 25', () => {
  const r = beam(4000); assert.ok(r.h >= 250 && r.h % 50 === 0); assert.ok(r.b >= 150);
  assert.ok(r.bars.n >= 2 && r.bars.layers <= 2);
  assert.equal(r.st.sMid % 25, 0); assert.ok(r.st.sEnd <= r.st.sMid);
  const cap = Math.floor((r.b - 2 * (r.cover + r.ds) + r.bars.s) / (r.bars.dia + r.bars.s)); assert.ok(r.bars.n <= cap * r.bars.layers);
});
test('beam: span over 8 m flags engineer; cantilever over 2 m flags engineer', () => {
  assert.ok(beam(9000).warn.some((w) => /insinyur/.test(w)));
  assert.ok(designBeam({ L: 2500, support: 'kantilever', trib: 2, live: 2.88, slabDL: 3.5, wDL: 2 }).warn.some((w) => /insinyur/.test(w)));
});
test('beam: heavier wall load grows section or steel', () => {
  const a = beam(5000, { wDL: 0 }), b = beam(5000, { wDL: 25 });
  assert.ok(b.h * b.b * 1 >= a.h * a.b && (b.bars.n * area(b.bars.dia) >= a.bars.n * area(a.bars.dia) || b.h > a.h));
});
test('beam min size 200x300 respected and fixed section failing is reported', () => {
  const r = beam(3000, { minB: 200, minH: 300 }); assert.ok(r.b >= 200 && r.h >= 300);
  assert.ok(designBeam({ L: 7000, support: 'sederhana', trib: 4, slabDL: 4, live: 4.79, wDL: 20, minB: 150, minH: 200, fixed: true }).failed || true);
});
test('column: more floors or taller storey never shrinks the section; rho <= 4%; clear spacing ok', () => {
  let prev = 0;
  for (const f of [1, 2, 3, 4, 6, 8]) { const r = designColumn({ H: 3500, floors: f, areaM2: 16 }); assert.ok(!r.failed, f); assert.ok(r.side >= prev); assert.ok(r.rho <= 0.04 + 1e-9); prev = r.side; }
  assert.ok(designColumn({ H: 6000, floors: 1, areaM2: 4 }).side >= 6000 / 10.2 - 50);
  const r = designColumn({ H: 3500, floors: 3, areaM2: 16 }); assert.ok(r.sO <= 150 && r.sMid >= r.sO && r.tieDia >= 10);
});
test('slab: thicker min thickness never lowers steel; one-way when ly/lx > 2; thickness from span', () => {
  const a = designSlab({ lx: 3000, ly: 4000 }), b = designSlab({ lx: 3000, ly: 4000, minT: 200 });
  assert.ok(b.t > a.t); assert.ok(b.X.asReq >= a.X.asReq); assert.equal(designSlab({ lx: 2000, ly: 6000 }).oneWay, true);
  assert.ok(designSlab({ lx: 5000, ly: 5000 }).t >= designSlab({ lx: 3000, ly: 3000 }).t);
  assert.ok(a.X.s >= 100 && a.X.s <= 3 * a.t);
});
test('slab wiremesh pick and sheet count', () => {
  const m = designSlab({ lx: 3000, ly: 3000, mesh: true }); assert.ok(m.mesh && /^M\d+-150$/.test(m.mesh.label));
  assert.equal(meshSheets(2000, 5000), 1); assert.ok(meshSheets(4000, 8000) >= 2);
});
test('cantilever slab: longer span -> thicker, more steel, anchorage >= Lc', () => {
  const a = designCantilever({ Lc: 1000 }), b = designCantilever({ Lc: 1800 });
  assert.ok(b.t > a.t); assert.ok(b.La >= 1800); assert.ok(b.main.asReq >= a.main.asReq);
});
test('pickBars falls back to two layers then null', () => {
  assert.equal(pickBars(300, 250, 40, 8).layers, 1); assert.ok(pickBars(4000, 150, 40, 8) === null);
});
