import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../../modules/registry.js';
import { evaluate } from '../../core/engine/index.js';
import { viewLayout } from '../../core/elevation/elevation.js';
import { auditView, variants } from '../layout.mjs';

test('auditView detects text-text, text-body, text-line and off-canvas (red check)', () => {
  const m = MODULES.find((x) => x.id === 'ics-balok');
  const L = viewLayout(evaluate(m, {}).parts, 'front', { title: 'T' });
  assert.deepEqual(auditView(L), []);
  const c = { x0: L.box.x0 + 10, y0: L.box.y0 + 10, x1: L.box.x0 + 400, y1: L.box.y0 + 100 };
  assert.ok(auditView({ ...L, labels: [...L.labels, c] }).includes('text-body'));
  assert.ok(auditView({ ...L, labels: [L.labels[0], { ...L.labels[0] }] }).includes('text-text'));
  assert.ok(auditView({ ...L, labels: [{ x0: -1e6, y0: 0, x1: -1e6 + 5, y1: 5 }] }).includes('off-canvas'));
  const first = L.svg.match(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/);
  const x = +first[1], y = +first[2];
  assert.ok(auditView({ ...L, labels: [{ x0: x - 30, y0: y - 30, x1: x + 30, y1: y + 30 }] }).includes('text-line'));
});

test('all modules x views x scenarios: no collisions, every label placed, overall dims present', () => {
  let views = 0;
  for (const m of MODULES.filter((x) => x.kind !== 'page')) {
    for (const [name, v] of variants(m, 12)) {
      let parts; try { parts = evaluate(m, v).parts; } catch { continue; }
      for (const view of ['front', 'side', 'top']) {
        const L = viewLayout(parts, view, { title: `${m.name} ${view}` });
        const bad = auditView(L);
        assert.deepEqual(bad, [], `${m.id} ${name} ${view}`);
        assert.equal(L.omitted, 0, `${m.id} ${name} ${view} omitted`);
        const has = (n) => [n - 1, n, n + 1].some((k) => L.svg.includes(`data-dim="${k}"`));
        assert.ok(has(Math.round(L.box.x1 - L.box.x0)) && has(Math.round(L.box.y1 - L.box.y0)), `${m.id} ${name} ${view} overall`);
        views++;
      }
    }
  }
  assert.ok(views > 1000);
});

test('structural sections: no collisions across all scenarios, callouts for every bar group, bars inside concrete', () => {
  let n = 0;
  for (const m of MODULES.filter((x) => x.structural)) {
    for (const [name, v] of variants(m, 30)) {
      let parts; try { parts = evaluate(m, v).parts; } catch { continue; }
      for (const view of ['sectMid', 'sectEnd']) {
        const L = viewLayout(parts, view, { axis: m.sectionAxis || 'x', title: m.name });
        assert.deepEqual(auditView(L), [], `${m.id} ${name} ${view}`);
        assert.equal(L.omitted, 0);
        assert.ok(L.callouts >= 2, `${m.id} ${name} ${view} callouts`);
        n++;
      }
      const conc = parts.filter((p) => p.shape !== 'bar');
      const lo = [0, 1, 2].map((k) => Math.min(...conc.map((p) => p.pos[k] - [p.w, p.h, p.d][k] / 2)));
      const hi = [0, 1, 2].map((k) => Math.max(...conc.map((p) => p.pos[k] + [p.w, p.h, p.d][k] / 2)));
      for (const p of parts.filter((q) => q.shape === 'bar')) {
        for (const q of p.path) for (let k = 0; k < 3; k++) {
          if (m.id === 'ics-kolom' && k === 1) continue; // starter bars project above the column for the lap
          assert.ok(q[k] >= lo[k] - 1 && q[k] <= hi[k] + 1, `${m.id} ${name} ${p.name} axis ${k}: ${q[k]} not in ${lo[k]}..${hi[k]}`);
        }
      }
    }
  }
  assert.ok(n > 300);
});
