// Rebar geometry: bars are centreline polylines with bend radii. Exact cut length = straight runs + arcs.
// A bar descriptor: { pts (sharp centreline vertices), path (arc-sampled, for drawing), len (mm), dia, kind, mark }.
import { bendDia, hookExt } from './code.js';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (v) => Math.hypot(...v);
const unit = (v) => { const n = norm(v); return v.map((x) => x / n); };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

// Turning angle (rad) at every interior vertex.
function turns(pts) {
  const out = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = unit(sub(pts[i], pts[i - 1])), b = unit(sub(pts[i + 1], pts[i]));
    out.push(Math.acos(Math.max(-1, Math.min(1, dot(a, b)))));
  }
  return out;
}

// Exact length of a polyline with every interior corner rounded by centreline radius r. Throws when a bend does not fit.
export function bentLength(pts, r) {
  const th = turns(pts), seg = pts.slice(1).map((p, i) => norm(sub(p, pts[i])));
  const t = th.map((a) => r * Math.tan(a / 2));
  for (let i = 0; i < seg.length; i++) {
    const need = (i > 0 ? t[i - 1] : 0) + (i < t.length ? t[i] : 0);
    if (need > seg[i] + 1e-6) throw new Error(`bend does not fit: segment ${i} ${seg[i].toFixed(1)} < ${need.toFixed(1)}`);
  }
  return seg.reduce((s, v) => s + v, 0) - 2 * t.reduce((s, v) => s + v, 0) + th.reduce((s, a) => s + r * a, 0);
}

// Same polyline with corners replaced by sampled arcs (drawing only): p(t) = p0 + r (sin t u + (1 - cos t) n).
export function arcPath(pts, r, stepDeg = 15) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const u = unit(sub(pts[i], pts[i - 1])), v = unit(sub(pts[i + 1], pts[i]));
    const a = Math.acos(Math.max(-1, Math.min(1, dot(u, v))));
    if (a < 1e-6) { out.push(pts[i]); continue; }
    const t = r * Math.tan(a / 2), p0 = pts[i].map((x, k) => x - u[k] * t), n = unit(v.map((x, k) => x - dot(v, u) * u[k]));
    const steps = Math.max(2, Math.ceil((a * 180) / Math.PI / stepDeg));
    for (let s = 0; s <= steps; s++) {
      const ang = (a * s) / steps;
      out.push(p0.map((x, k) => x + r * (Math.sin(ang) * u[k] + (1 - Math.cos(ang)) * n[k])));
    }
  }
  out.push(pts[pts.length - 1]);
  return out.map((p) => p.map((x) => Math.round(x * 10) / 10));
}

// Describe a bar. kind: 'main' | 'stirrup' (decides the minimum bend diameter).
export function bar(pts, dia, { kind = 'main', mark = '', type = 'lurus' } = {}) {
  const r = bendDia(dia, kind) / 2 + dia / 2;
  const len = pts.length > 2 ? bentLength(pts, r) : norm(sub(pts[1], pts[0]));
  return { pts, path: pts.length > 2 ? arcPath(pts, r) : pts, len: Math.round(len * 10) / 10, dia, kind, mark, type };
}

// 2D section helpers. plane(axis, at) maps local (u, v) to world points: axis x: u=z, v=y; axis y: u=x, v=z; axis z: u=x, v=y.
export const plane = (axis, at) => ({
  x: ([u, v]) => [at, v, u], y: ([u, v]) => [u, at, v], z: ([u, v]) => [u, v, at],
}[axis]);

// Closed rectangular stirrup / tie, centreline rectangle Wc x Hc centred on (0,0), 135 deg hooks at the top-left corner.
// Returns 2D sharp points; tails are lengthened by the bend tangent so the straight tail is hookExt(ds,135).
export function stirrupPts(Wc, Hc, ds) {
  const r = bendDia(ds, 'stirrup') / 2 + ds / 2, tail = r * Math.tan((135 * Math.PI) / 360) + hookExt(ds, 135), k = Math.SQRT1_2;
  const TL = [-Wc / 2, Hc / 2], TR = [Wc / 2, Hc / 2], BR = [Wc / 2, -Hc / 2], BL = [-Wc / 2, -Hc / 2];
  const H = [TL[0] + tail * k, TL[1] - tail * k];
  return [H, TL, TR, BR, BL, TL, H];
}
// Straight cross-tie with 135 deg hooks at both ends, across the local u axis at height v.
export function crossTiePts(Wc, v, ds) {
  const r = bendDia(ds, 'stirrup') / 2 + ds / 2, tail = r * Math.tan((135 * Math.PI) / 360) + hookExt(ds, 135), k = Math.SQRT1_2;
  return [[-Wc / 2 + tail * k, v - tail * k], [-Wc / 2, v], [Wc / 2, v], [Wc / 2 - tail * k, v - tail * k]];
}
