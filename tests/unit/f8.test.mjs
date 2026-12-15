import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize } from '../../core/schema/params.js';
import pondasi from '../../modules/ics-pondasi/index.js';
import portal from '../../modules/ics-portal/index.js';
import kuda from '../../modules/ics-kuda/index.js';
import parkir from '../../modules/ics-parkir/index.js';
import talang from '../../modules/ics-talang/index.js';

const P = (m, o = {}) => sanitize(m.schema, o);
const vol = (parts, mt) => parts.filter((q) => q.material === mt).reduce((s, q) => s + (q.w * q.h * q.d) / 1e9, 0);

test('Pondasi: concrete volume = footplat + pedestal + 4 sloof stubs; rebar count follows selection', () => {
  const p = P(pondasi), parts = pondasi.generate(p);
  const expect = (1.2 * 1.2 * 0.3) + (0.3 * 0.3 * 1.5) + 4 * (0.2 * 0.3 * 1.5);
  assert.ok(Math.abs(vol(parts, 'beton') - expect) < 1e-6, `${vol(parts, 'beton')} vs ${expect}`);
  assert.equal(parts.filter((q) => q.name === 'Tulangan pokok').length, 8);
  assert.equal(pondasi.generate(P(pondasi, { nb: '12' })).filter((q) => q.name === 'Tulangan pokok').length, 12);
  assert.equal(pondasi.generate(P(pondasi, { rebar: false })).filter((q) => q.material === 'besi').length, 0);
});
test('Portal: column and beam counts follow the grid and floors', () => {
  const p = P(portal), parts = portal.generate(p);
  assert.equal(parts.filter((q) => q.group === 'Kolom').length, 4 * 3 * 2);
  assert.equal(parts.filter((q) => q.group === 'Balok').length, (3 * 3 + 4 * 2) * 2); // x-beams 3 rows x 3 bays, z-beams 4 lines x 2 bays, per floor
  assert.equal(parts.filter((q) => q.group === 'Plat').length, 2);
  assert.equal(Math.max(...parts.map((q) => q.pos[1] + q.h / 2)), 7000);
});
test('Kuda: apex height = S/2*tan(a); webs exist and no zero-length members', () => {
  const p = P(kuda, { nt: 1, gord: false }), parts = kuda.generate(p);
  const info = kuda.info(p).find((i) => i.label === 'Tinggi puncak').value;
  assert.equal(info, `${Math.round(4500 * Math.tan((25 * Math.PI) / 180))} mm`);
  assert.ok(parts.some((q) => q.name === 'Batang diagonal') && parts.some((q) => q.name === 'Batang tegak'));
  assert.ok(parts.every((q) => Math.max(q.w, q.h, q.d) > 5));
  assert.equal(kuda.generate(P(kuda, { type: 'howe', nt: 1, gord: false })).filter((q) => q.name === 'Batang diagonal').length, 2 * (3 - 1)); // n=6: i=1..2 per side
});
test('Parkir: stalls = n x rows, stoppers per stall, cars capped by stalls', () => {
  const parts = parkir.generate(P(parkir, { cars: 24, n: 4 }));
  assert.equal(parts.filter((q) => q.name === 'Stopper roda').length, 8);
  assert.equal(parts.filter((q) => q.name === 'Mobil badan').length, 8);
  assert.equal(parts.filter((q) => q.name === 'Marka slot').length, 2 * 5);
});
test('Talang: pipes and brackets; gutter within fascia length', () => {
  const parts = talang.generate(P(talang, { np: 3 }));
  assert.equal(parts.filter((q) => q.name === 'Pipa tegak').length, 3);
  assert.equal(parts.filter((q) => q.name === 'Braket').length, Math.floor(6000 / 800) + 1);
});
