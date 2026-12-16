import test from 'node:test';
import assert from 'node:assert/strict';
import { structSchedule, structTables, cutPlan } from '../../core/struct/bbs.js';
import { MODULES } from '../../modules/registry.js';
import { evaluate } from '../../core/engine/index.js';
import { kgPerM } from '../../core/struct/code.js';

test('cutPlan: first-fit decreasing, flags > stock', () => {
  assert.deepEqual(cutPlan([6000, 6000, 4000, 8000]), { stock: 2, waste: 0, over: 0 });
  assert.equal(cutPlan([13000]).over, 1);
});
test('structSchedule kg equals sum of bar kg, grouped counts add up', () => {
  for (const m of MODULES.filter((x) => x.structural)) {
    const { parts } = evaluate(m, {});
    const s = structSchedule(parts);
    const kg = parts.filter((p) => p.shape === 'bar' && p.material === 'tulangan').reduce((a, p) => a + p.len / 1000 * kgPerM(p.dia) * p.qty, 0);
    assert.ok(Math.abs(s.kgBar - kg) / kg < 0.002, `${m.id} ${s.kgBar} vs ${kg}`);
    assert.equal(s.bbs.reduce((a, r) => a + r.qty, 0), parts.filter((p) => p.shape === 'bar' && p.material === 'tulangan').reduce((a, p) => a + p.qty, 0));
    assert.ok(s.beton > 0 && s.bekisting > 0 && s.rasio > 30 && s.rasio < 400, `${m.id} rasio ${s.rasio}`);
    const t = structTables(s);
    assert.ok(t.bbs.length > 2 && t.rekap.length > 1);
  }
});
test('dak wiremesh mode reports sheets', () => {
  const dak = MODULES.find((x) => x.id === 'ics-dak');
  const s = structSchedule(evaluate(dak, { mesh: true, lx: 3000, ly: 3000 }).parts);
  assert.ok(s.meshSheets > 0, JSON.stringify(s.mesh));
});
