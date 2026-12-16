// Cross-section through the structural parts: concrete outline, bar circles, stirrup loops, callouts and overall dimensions.
import { mat } from '../schema/materials.js';
import { OFF, GAP, dimensions, textLen, TW } from './dims.js';

const r1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const AX = { x: 0, y: 1, z: 2 };
// plane normal axis -> screen (u,v): x-cut: u=z, v=-y ; y-cut: u=x, v=z
const SCR = { x: ([, y, z]) => [z, -y], y: ([x, , z]) => [x, z], z: ([x, y]) => [x, -y] };

// frac: position of the cut along the axis in the concrete's extent (0..1)
export function sectionLayout(parts, { axis = 'x', frac = 0.5, title = '', width = 600 } = {}) {
  const k = AX[axis], f = SCR[axis];
  const conc = parts.filter((p) => p.shape !== 'bar');
  const lo = Math.min(...conc.map((p) => p.pos[k] - [p.w, p.h, p.d][k] / 2)), hi = Math.max(...conc.map((p) => p.pos[k] + [p.w, p.h, p.d][k] / 2));
  const at = lo + (hi - lo) * frac;
  const cuts = conc.filter((p) => Math.abs(p.pos[k] - at) <= [p.w, p.h, p.d][k] / 2).map((p) => {
    const c = f(p.pos), [w, h, d] = [p.w, p.h, p.d], sz = axis === 'x' ? [d, h] : axis === 'y' ? [w, d] : [w, h];
    return { x0: c[0] - sz[0] / 2, y0: c[1] - sz[1] / 2, x1: c[0] + sz[0] / 2, y1: c[1] + sz[1] / 2 };
  });
  const bars = parts.filter((p) => p.shape === 'bar');
  const loops = new Map(), dots = new Map();
  for (const p of bars) {
    const cs = p.pts.map((q) => q[k]);
    if (Math.max(...cs) - Math.min(...cs) < 1) { // lies in a plane normal to the axis: stirrup loop or a bar parallel to the cut, drawn as lines
      const a = cs[0], o = loops.get(p.mark) || [];
      o.push({ p, a }); loops.set(p.mark, o);
      continue;
    }
    for (let i = 1; i < p.pts.length; i++) {
      const a = p.pts[i - 1], b = p.pts[i], da = a[k], db = b[k];
      if (Math.abs(db - da) < 1e-6 || (at - da) * (at - db) > 0) continue;
      const t = (at - da) / (db - da), q = a.map((v, j) => v + (b[j] - v) * t), s = f(q);
      const key = `${p.mark}|${p.dia}`, o = dots.get(key) || { mark: p.mark, dia: p.dia, pts: [] };
      if (!o.pts.some((e) => Math.hypot(e[0] - s[0], e[1] - s[1]) < p.dia * 0.4)) o.pts.push(s);
      dots.set(key, o);
    }
  }
  const full = { x0: Math.min(...cuts.map((c) => c.x0)), y0: Math.min(...cuts.map((c) => c.y0)), x1: Math.max(...cuts.map((c) => c.x1)), y1: Math.max(...cuts.map((c) => c.y1)) };
  // wide slabs: show a strip of the width only (dimension omitted, callouts give spacing instead)
  const fh = full.y1 - full.y0, strip = Math.max(1000, 6 * fh), clip = full.x1 - full.x0 > strip * 1.05;
  const box = clip ? { ...full, x1: full.x0 + strip } : full;
  if (clip) for (const c of cuts) { c.x0 = Math.max(c.x0, box.x0); c.x1 = Math.min(c.x1, box.x1); }
  for (const o of dots.values()) if (clip) o.pts = o.pts.filter((q) => q[0] >= box.x0 && q[0] <= box.x1);
  const w = box.x1 - box.x0, h = box.y1 - box.y0, big = Math.max(w, h), fs = clip ? Math.max(h / 3.5, big / 40) : big / 16, sw = big / 400;
  let body = cuts.map((c) => `<rect x="${r1(c.x0)}" y="${r1(c.y0)}" width="${r1(c.x1 - c.x0)}" height="${r1(c.y1 - c.y0)}" fill="${mat('beton').color}" fill-opacity="0.18" stroke="#2b3138" stroke-width="${sw}"/>`).join('');
  const col = mat('tulangan').color, callouts = [];
  const clipDef = `<defs><clipPath id="cl"><rect x="${r1(box.x0)}" y="${r1(box.y0)}" width="${r1(box.x1 - box.x0)}" height="${r1(box.y1 - box.y0)}"/></clipPath></defs>`;
  for (const [mark, arr] of loops) {
    const ord = arr.slice().sort((a, b) => Math.abs(a.a - at) - Math.abs(b.a - at)), pick = ord[0];
    const as = [...new Set(arr.map((e) => Math.round(e.a)))].sort((a, b) => a - b), i = as.indexOf(Math.round(pick.a));
    const gaps = [as[i + 1] - as[i], as[i] - as[i - 1]].filter((g) => g > 0);
    const sp = gaps.length ? Math.round(Math.min(...gaps) / 5) * 5 : 0;
    const sp2 = pick.p.pts.map(f);
    const at2 = sp2.reduce((a, q) => (Math.min(q[0], box.x1) > Math.min(a[0], box.x1) ? q : a), sp2[0]);
    body += `<polyline data-bar="${esc(mark)}" points="${sp2.map((q) => q.map(r1).join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${pick.p.dia}" stroke-linejoin="round" clip-path="url(#cl)"/>`;
    callouts.push({ text: `${mark} ${pick.p.dia <= 12 ? 'Ø' : 'D'}${pick.p.dia}${sp ? '-' + sp : ''}`, at: [Math.min(at2[0], box.x1 - pick.p.dia), at2[1]], v: at2[1] });
  }
  for (const o of dots.values()) {
    body += o.pts.map(([u, v]) => `<circle data-bar="${esc(o.mark)}" cx="${r1(u)}" cy="${r1(v)}" r="${o.dia / 2}" fill="${col}" stroke="#2b3138" stroke-width="${sw * 0.5}"/>`).join('');
    const tip = o.pts.reduce((a, q) => (q[0] > a[0] ? q : a), o.pts[0]);
    const us = o.pts.map((q) => q[0]).sort((a, b) => a - b), gp = us.slice(1).map((v, i) => v - us[i]).sort((a, b) => a - b), spc = gp.length ? Math.round(gp[Math.floor(gp.length / 2)] / 5) * 5 : 0;
    if (!o.pts.length) continue;
    callouts.push({ text: clip && spc > 0 ? `${o.mark} D${o.dia}-${spc}` : `${o.mark} ${o.pts.length}D${o.dia}`, at: tip, v: o.pts.reduce((s, q) => s + q[1], 0) / o.pts.length });
  }
  // callouts stacked right of the section, ordered by height so leaders do not cross
  callouts.sort((a, b) => a.v - b.v);
  const off = fs * 1.2, x0 = box.x1 + off + fs * 1.5, stack = [];
  let y = box.y0 - fs * 0.2;
  for (const c of callouts) { y = Math.max(y, Math.min(c.v - fs / 2, box.y1 - fs * 0.2)); stack.push({ ...c, r: { x0, y0: y, x1: x0 + textLen(c.text, fs), y1: y + fs } }); y += fs * 1.45; }
  const lw = Math.max(...stack.map((c) => c.r.x1 - x0), 0), mL = fs * (OFF + GAP + 0.5), mB = fs * (OFF + GAP + 0.5), mR = off + fs * 1.5 + lw + fs * 0.5, band = fs * 3.2;
  const bottom = Math.max(box.y1 + mB, y + fs * 0.5);
  const vb = [box.x0 - mL, box.y0 - band, w + mL + mR, bottom - box.y0 + band];
  const canvas = { x0: vb[0], y0: vb[1] + band, x1: vb[0] + vb[2], y1: vb[1] + vb[3] };
  const dm = dimensions({ box, bx: [box.x0, box.x1], by: [box.y0, box.y1], fs, sw, canvas, skipH: clip });
  const labels = [...dm.labels];
  let lead = '', txt = '';
  for (const c of stack) {
    const r = c.r;
    labels.push(r);
    lead += `<line x1="${r1(c.at[0])}" y1="${r1(c.at[1])}" x2="${r1(x0 - fs * 0.2)}" y2="${r1(r.y0 + fs / 2)}" stroke="#7c2d12" stroke-width="${sw * 0.7}"/>`;
    txt += `<text x="${r1(x0)}" y="${r1(r.y0 + fs * 0.82)}" font-size="${r1(fs)}" fill="#7c2d12" font-family="sans-serif" data-callout="${esc(c.text)}">${esc(c.text)}</text>`;
  }
  const t = title ? `${title} · mm${clip ? ` · lebar ditampilkan ${Math.round(w)} dari ${Math.round(full.x1 - full.x0)}` : ''}` : '';
  const tfs = Math.min(fs, (vb[2] - 2 * fs) / (Math.max(1, t.length) * TW * 1.04));
  const trect = title ? { x0: vb[0] + fs * 0.5, y0: vb[1] + fs * 0.4, x1: vb[0] + fs * 0.5 + textLen(t, tfs), y1: vb[1] + fs * 0.4 + tfs * 1.2 } : null;
  const cap = title ? `<text x="${r1(trect.x0)}" y="${r1(trect.y0 + tfs)}" font-size="${r1(tfs)}" fill="#1c2329" font-family="sans-serif" font-weight="600" data-title="1">${esc(t)}</text>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r1).join(' ')}" width="${width}" height="${Math.round((width * vb[3]) / vb[2])}" data-view="section">${clipDef}${body}${dm.svg}${lead}${txt}${cap}</svg>`;
  return { fs, svg, vb, box, labels, title: trect, omitted: dm.omitted, polys: cuts.map((c) => [[c.x0, c.y0], [c.x1, c.y0], [c.x1, c.y1], [c.x0, c.y1]]), bars: [], callouts: callouts.length };
}
