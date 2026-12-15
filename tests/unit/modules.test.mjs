// Generic contract tests run against every registered module.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../../modules/registry.js';
import { defaults, sanitize, validateSchema, allParams } from '../../core/schema/params.js';
import { validateParts, bounds, findOverlaps, areaM2, volumeM3 } from '../../core/geometry/parts.js';
import { buildSchedule } from '../../core/schedule/schedule.js';
import { rabExport } from '../../core/export/rab.js';
import { mat } from '../../core/schema/materials.js';

function rng(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; }

function variants(m) {
  const d = defaults(m.schema), out = [['default', d]];
  for (const p of m.presets) out.push([`preset:${p.name}`, sanitize(m.schema, { ...d, ...p.params })]);
  const min = {}, max = {};
  for (const p of allParams(m.schema)) { min[p.key] = p.type === 'number' ? p.min : p.def; max[p.key] = p.type === 'number' ? p.max : p.def; }
  out.push(['min', sanitize(m.schema, min)], ['max', sanitize(m.schema, max)]);
  const r = rng(7);
  for (let i = 0; i < 40; i++) {
    const v = {};
    for (const p of allParams(m.schema)) v[p.key] = p.type === 'number' ? p.min + r() * (p.max - p.min) : p.type === 'bool' ? r() > 0.5 : p.options[Math.floor(r() * p.options.length)].v;
    out.push([`fuzz${i}`, sanitize(m.schema, v)]);
  }
  return out;
}

for (const m of MODULES.filter((x) => x.kind !== 'page')) {
  test(`${m.name}: schema + presets valid`, () => {
    assert.deepEqual(validateSchema(m.schema), []);
    assert.ok(m.presets.length >= 2);
    assert.match(m.name, /^ICS-/);
  });

  test(`${m.name}: parts valid, in envelope, no overlap, schedule consistent`, () => {
    for (const [label, p] of variants(m)) {
      const parts = m.generate(p);
      const ctx = `${label} ${JSON.stringify(p)}`;
      assert.deepEqual(validateParts(parts), [], ctx);
      const e = m.envelope(p), b = bounds(parts), tol = 0.6;
      ['x', 'y', 'z'].forEach((ax, i) => {
        assert.ok(b.min[i] >= e[ax][0] - tol && b.max[i] <= e[ax][1] + tol, `${ctx}: ${ax} bounds ${b.min[i]}..${b.max[i]} vs ${e[ax]}`);
      });
      const ov = findOverlaps(parts, 1).filter(([a, c]) => !(m.overlapOk && m.overlapOk(a, c)));
      assert.deepEqual(ov, [], `${ctx}: overlaps`);
      const sch = buildSchedule(parts);
      assert.equal(sch.totals.qty, parts.reduce((s, q) => s + q.qty, 0), `${ctx}: cut list qty`);
      assert.equal(sch.rows.reduce((s, r) => s + r.qty, 0), parts.length, ctx);
      const area = parts.filter((q) => mat(q.material).kind !== 'piece').reduce((s, q) => s + areaM2(q) * q.qty, 0);
      const vol = parts.filter((q) => mat(q.material).kind !== 'piece').reduce((s, q) => s + volumeM3(q) * q.qty, 0);
      assert.ok(Math.abs(sch.totals.area - area) < 1e-9 && Math.abs(sch.totals.volume - vol) < 1e-9, ctx);
      const rab = rabExport(m, p, parts, { now: 'x' });
      assert.equal(rab.rows.reduce((s, i) => s + i.jumlah_part, 0), parts.length, ctx);
      assert.ok(rab.rows.every((r) => Number.isFinite(r.jumlah) && r.volume > 0), ctx);
    }
  });

  test(`${m.name}: deterministic + params change output`, () => {
    const d = defaults(m.schema);
    assert.deepEqual(m.generate(d), m.generate(d));
    const sigs = new Set(variants(m).map(([, p]) => JSON.stringify(m.generate(p).map((q) => [q.w, q.h, q.d, q.pos]))));
    assert.ok(sigs.size > 3);
  });
}
