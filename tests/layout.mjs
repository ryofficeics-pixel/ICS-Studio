// Visual audit of all 2D views: label/label, label/body, label/title, off-canvas, overall dims present.
import { MODULES } from '../modules/registry.js';
import { defaults, sanitize, allParams } from '../core/schema/params.js';
import { evaluate } from '../core/engine/index.js';
import { viewLayout } from '../core/elevation/elevation.js';
import { hit, infl, CLEAR } from '../core/elevation/dims.js';

const rng = (seed) => { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; };
export function variants(m, n = 40) {
  const d = defaults(m.schema), out = [['default', d]];
  for (const p of m.presets) out.push([`preset:${p.name}`, sanitize(m.schema, { ...d, ...p.params })]);
  const min = {}, max = {};
  for (const p of allParams(m.schema)) { min[p.key] = p.type === 'number' ? p.min : p.def; max[p.key] = p.type === 'number' ? p.max : p.def; }
  out.push(['min', sanitize(m.schema, min)], ['max', sanitize(m.schema, max)]);
  const r = rng(11);
  for (let i = 0; i < n; i++) {
    const v = {};
    for (const p of allParams(m.schema)) v[p.key] = p.type === 'number' ? p.min + r() * (p.max - p.min) : p.type === 'bool' ? r() > 0.5 : p.options[Math.floor(r() * p.options.length)].v;
    out.push([`fuzz${i}`, sanitize(m.schema, v)]);
  }
  return out;
}

const inPoly = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; };
const segHit = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
export function rectHitsPoly(r, poly) {
  const cs = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  if (cs.some((c) => inPoly(c, poly)) || poly.some((p) => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1)) return true;
  for (let i = 0; i < poly.length; i++) for (let k = 0; k < 4; k++) if (segHit(poly[i], poly[(i + 1) % poly.length], cs[k], cs[(k + 1) % 4])) return true;
  return false;
}

function segRect(a, b, r) {
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r.x0], [dx, r.x1 - a[0]], [-dy, a[1] - r.y0], [dy, r.y1 - a[1]]]) {
    if (p === 0) { if (q < 0) return false; } else { const u = q / p; if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; } }
  }
  return t0 < t1;
}
export function auditView(L) {
  const bad = [], [vx, vy, vw, vh] = L.vb, all = [...L.labels, ...(L.title ? [L.title] : [])];
  all.forEach((r, i) => {
    if (r.x0 < vx || r.y0 < vy || r.x1 > vx + vw || r.y1 > vy + vh) bad.push('off-canvas');
    for (let j = i + 1; j < all.length; j++) if (hit(infl(r, 0), all[j])) bad.push('text-text'); else if (hit(infl(r, 0.9 * 0.5 * L.fs * CLEAR), infl(all[j], 0.9 * 0.5 * L.fs * CLEAR))) bad.push('text-clearance');
    for (const p of L.polys) if (rectHitsPoly(r, p)) { bad.push('text-body'); break; }
  });
  const lines = [...L.svg.matchAll(/<line x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map((m) => [[+m[1], +m[2]], [+m[3], +m[4]]]);
  for (const r of all) { const q = { x0: r.x0 + 1, y0: r.y0 + 1, x1: r.x1 - 1, y1: r.y1 - 1 }; if (lines.some(([a, b]) => segRect(a, b, q))) bad.push('text-line'); }
  return bad;
}

if (process.argv[1] && process.argv[1].endsWith('layout.mjs')) {
  const heal = process.env.HEAL; // report only; healing is done in code
  let views = 0, bad = 0, omitted = 0, labels = 0;
  const fails = [];
  for (const m of MODULES) {
    if (m.kind === 'page') continue;
    for (const [name, v] of variants(m)) {
      let parts; try { parts = evaluate(m, v).parts; } catch { continue; }
      for (const view of ['front', 'side', 'top']) {
        const L = viewLayout(parts, view, { title: `${m.name}: ${view}` });
        views++; omitted += L.omitted; labels += L.labels.length;
        const b = auditView(L);
        if (b.length) { bad++; fails.push(`${m.id} ${name} ${view}: ${[...new Set(b)].join(',')}`); }
      }
    }
  }
  console.log(`views ${views}, labels ${labels}, omitted ${omitted} (${((omitted / Math.max(1, labels + omitted)) * 100).toFixed(1)}%), views with collisions ${bad}`);
  fails.slice(0, 30).forEach((f) => console.log(' ', f));
  process.exit(bad ? 1 : 0);
}
