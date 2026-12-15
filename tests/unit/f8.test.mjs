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

import odu from '../../modules/ics-odu/index.js';
import tangga from '../../modules/ics-tangga/index.js';
import rak from '../../modules/ics-rak/index.js';
import rolling from '../../modules/ics-rolling/index.js';
import septic from '../../modules/ics-septic/index.js';
import { bounds } from '../../core/geometry/parts.js';

test('Odu: unit count, bracket arms only for wall mount, floor pad only for floor mount', () => {
  const w = odu.generate(P(odu, { n: 2 })), f = odu.generate(P(odu, { mount: 'lantai' }));
  assert.equal(w.filter((q) => q.name === 'Unit luar').length, 2);
  assert.equal(w.filter((q) => q.name === 'Lengan braket').length, 4);
  assert.equal(f.filter((q) => q.name === 'Lengan braket').length, 0);
  assert.equal(f.filter((q) => q.name === 'Pondasi unit').length, 1);
});
test('Tangga: riser count from height, landing splits flights, Blondel flag', () => {
  const p = P(tangga), parts = tangga.generate(p), N = Math.round(3200 / 180);
  assert.equal(parts.filter((q) => q.group === 'Injakan').length, N);
  assert.equal(parts.filter((q) => q.group === 'Bordes').length, 1);
  assert.equal(tangga.generate(P(tangga, { landing: false })).filter((q) => q.group === 'Bordes').length, 0);
  assert.equal(tangga.info(p).find((i) => i.label.startsWith('Rumus')).ok, true); // 2*180+270 = 630
  assert.equal(tangga.info(P(tangga, { g: 320 })).find((i) => i.label.startsWith('Rumus')).ok, false);
  assert.ok(Math.abs(Math.max(...parts.filter((q) => q.group === 'Injakan').map((q) => q.pos[1] + q.h / 2)) - 3200) < 1e-6); // top tread = floor level
});
test('Rak: palet positions = bays x 2 x levels; uprights = (bays+1) x 2; beams per level above floor', () => {
  const parts = rak.generate(P(rak));
  assert.equal(parts.filter((q) => q.name === 'Palet kayu').length, 3 * 2 * 3);
  assert.equal(parts.filter((q) => q.name === 'Tiang rak').length, 8);
  assert.equal(parts.filter((q) => q.name === 'Balok beam').length, 3 * 2 * 2);
});
test('Rolling: slats cover the door height; opening 50% halves visible slats', () => {
  const full = rolling.generate(P(rolling)).filter((q) => q.name === 'Bilah pintu'), half = rolling.generate(P(rolling, { open: 50 })).filter((q) => q.name === 'Bilah pintu');
  assert.ok(half.length < full.length * 0.6 && half.length > full.length * 0.4);
  const top = Math.max(...full.map((q) => q.pos[1] + q.h / 2));
  assert.ok(Math.abs(top - 2800) < 3);
});
test('Septic: partitions = chambers - 1, resapan only when enabled, effective volume', () => {
  assert.equal(septic.generate(P(septic, { nc: 3 })).filter((q) => q.group === 'Sekat').length, 2);
  assert.equal(septic.generate(P(septic, { res: false })).filter((q) => q.group === 'Resapan').length, 0);
  assert.equal(septic.info(P(septic))[0].value, `${((2400 * 1200 * 1200) / 1e9).toFixed(2)} m³`);
});

import garasi from '../../modules/ics-garasi/index.js';
import kolam from '../../modules/ics-kolam/index.js';
import tandon from '../../modules/ics-tandon/index.js';
import mezanin from '../../modules/ics-mezanin/index.js';

test('Garasi: closed = all panels vertical within the opening; fully open = all above the opening', () => {
  const closed = garasi.generate(P(garasi)).filter((q) => q.group === 'Panel'), open = garasi.generate(P(garasi, { open: 100 })).filter((q) => q.group === 'Panel');
  assert.equal(closed.length, 5);
  assert.ok(closed.every((q) => q.pos[1] + q.h / 2 <= 2200 + 1e-6));
  assert.ok(open.every((q) => q.pos[1] - q.h / 2 >= 2200 - 1e-6));
  assert.equal(closed.filter((q) => q.material === 'kaca').length, 1);
});
test('Kolam: steps follow ns, water fills the interior, deck optional', () => {
  const p = P(kolam), parts = kolam.generate(p);
  assert.equal(parts.filter((q) => q.group === 'Tangga').length, 2);
  const wv = parts.filter((q) => q.group === 'Air').reduce((s, q) => s + q.w * q.h * q.d, 0);
  const full = (6000 - 40) * (3000 - 40) * (1200 - 20 - 150);
  assert.ok(wv < full && wv > full * 0.9, `${wv} vs ${full}`);
  assert.equal(kolam.generate(P(kolam, { dk: 0 })).filter((q) => q.group === 'Dek').length, 0);
});
test('Tandon: capacity from diameter and height; braces per level', () => {
  assert.equal(tandon.info(P(tandon, { td: 1200, th: 1800 }))[0].value, `${Math.round(Math.PI / 4 * 1.2 * 1.2 * 1.8 * 1000)} liter`);
  assert.equal(tandon.generate(P(tandon)).filter((q) => q.name === 'Ikatan x').length, 3 * 2);
  assert.equal(tandon.generate(P(tandon, { ladder: false })).filter((q) => q.group === 'Tangga').length, 0);
});
test('Mezanin: column grid from span, deck top at Hm, bondek changes material', () => {
  const parts = mezanin.generate(P(mezanin));
  assert.equal(parts.filter((q) => q.name === 'Kolom').length, (Math.ceil(8000 / 3000) + 1) * (Math.ceil(5000 / 3000) + 1));
  assert.equal(Math.max(...parts.filter((q) => q.group === 'Dek').map((q) => q.pos[1] + q.h / 2)), 3000);
  assert.ok(mezanin.generate(P(mezanin, { deck: 'bondek' })).some((q) => q.name === 'Pelat bondek'));
});
