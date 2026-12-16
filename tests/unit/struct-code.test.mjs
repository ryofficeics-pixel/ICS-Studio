import test from 'node:test';
import assert from 'node:assert/strict';
import { kgPerM, hookExt, bendDia, ld, lapTension, lapCompression, ldh, asFlexure, asMinBeam, area, SUPPORT } from '../../core/struct/code.js';

test('weight per metre', () => { assert.ok(Math.abs(kgPerM(16) - 1.579) < 0.001); assert.ok(Math.abs(kgPerM(8) - 0.395) < 0.001); });
test('hooks: 135 deg stirrup ext = max(6db,75)', () => { assert.equal(hookExt(8, 135), 75); assert.equal(hookExt(13, 135), 78); assert.equal(hookExt(16, 90), 192); assert.equal(hookExt(10, 180), 65); });
test('bend diameters (25.3)', () => { assert.equal(bendDia(8, 'stirrup'), 32); assert.equal(bendDia(19, 'stirrup'), 114); assert.equal(bendDia(16), 96); assert.equal(bendDia(32), 256); });
test('ld and splices: D16 bottom = 40 db => 640, class B 1.3x = 832; top bar x1.3', () => {
  assert.equal(ld(16), 640); assert.equal(lapTension(16), 832); assert.equal(ld(16, { top: true }), 832);
  assert.equal(ld(25), Math.ceil(420 / (1.7 * 5) * 25)); assert.ok(ld(10) >= 300);
});
test('compression lap 0.071 fy db (>=300) and hook development', () => {
  assert.equal(lapCompression(16), Math.ceil(0.071 * 420 * 16)); assert.equal(lapCompression(10), 300);
  assert.equal(ldh(16), Math.ceil(Math.max(128, 150, 0.24 * 420 * 16 / 5)));
});
test('As from Mu: hand check 200x400, d=340, Mu=60 kNm -> As ~ 508 mm2', () => {
  const r = asFlexure(60e6, 200, 340);
  const a = r.as * 420 / (0.85 * 25 * 200), mu = 0.9 * r.as * 420 * (340 - a / 2);
  assert.ok(Math.abs(mu - 60e6) / 60e6 < 1e-6); assert.ok(r.ok);
  assert.ok(Math.abs(r.as - 508) < 15, String(r.as));
});
test('As flags section too small and over-reinforced', () => {
  assert.equal(asFlexure(500e6, 200, 300).ok, false);
  assert.equal(asFlexure(0, 200, 300).as, 0);
  assert.ok(asMinBeam(200, 340) > 200); assert.ok(area(16) > 200 && area(16) < 202);
  assert.ok(SUPPORT.sederhana.pos > SUPPORT.dua.pos);
});
