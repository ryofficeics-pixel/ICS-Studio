// Dimension chains with greedy collision-free label placement (bottom = horizontal, left = vertical).
export const TW = 0.58; // text width per character, in em (sans-serif digits)
const PAD = 0.04;
export const infl = (r, d) => ({ x0: r.x0 - d, y0: r.y0 - d, x1: r.x1 + d, y1: r.y1 + d });
export const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
export const textLen = (s, fs) => String(s).length * fs * TW * (1 + PAD);
const r1 = (v) => Math.round(v * 10) / 10;

// vals: sorted unique coordinates; tol merges values closer than tol
export function breaks(vals, tol = 1) {
  const s = [...vals].sort((a, b) => a - b), out = [];
  for (const v of s) if (!out.length || v - out[out.length - 1] > tol) out.push(v);
  return out;
}

// ICS-ENG-CAD-STD-001 §8.2/8.3 ratios to text height 2.5 mm: first chain 10 mm (4x), parallel chains 7 mm (2.8x), ext offset 1 mm, overshoot 1.5 mm, text clearance 1 mm.
export const OFF = 4, GAP = 2.8, CLEAR = 0.4;
export const MAX_BREAKS = 16; // shortcut: more breakpoints than this -> overall dimension only, raise when a module needs denser chains

// How many tiers the margin must hold.
export const tierCount = (nb) => (nb > 2 && nb <= MAX_BREAKS ? 2 : 1);

// Draws dimension lines and labels. Returns { svg, labels:[rect], omitted:n, merged:n }.
// box: body extent in mm screen coords; bx/by: breakpoints on u and v axes; obstacles: rects that labels must avoid.
// Self-healing: a chain segment whose label finds no free slot is merged into its neighbour and the chain is laid out again.
export function dimensions({ box, bx, by, fs, sw, obstacles = [], canvas = null, skipH = false }) {
  const gap = fs * GAP, off = fs * OFF, t = sw * 1.4, cl = fs * CLEAR / 2;
  const thin = (x0, y0, x1, y1) => ({ x0: Math.min(x0, x1) - t, y0: Math.min(y0, y1) - t, x1: Math.max(x0, x1) + t, y1: Math.max(y0, y1) + t });
  const seg = (x1, y1, x2, y2, extra = '') => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#0f766e" stroke-width="${t}"${extra}/>`;
  const tick = (x, y) => seg(x - fs * 0.25, y + fs * 0.25, x + fs * 0.25, y - fs * 0.25);
  const text = (s, cx, cy, vert, r) => `<text x="${r1(cx)}" y="${r1(cy)}" font-size="${r1(fs)}" text-anchor="middle" fill="#0f766e" font-family="sans-serif"${vert ? ` transform="rotate(-90 ${r1(cx)} ${r1(cy)})"` : ''} data-dim="${s}">${s}</text>`;

  // one dimension line along axis 'h' (below the body) or 'v' (left of it) through pts; labels may use row 0 or a staggered row 1
  const run = (axis, pts, tier, placed, loose = false) => {
    const h = axis === 'h', n = pts.length, labels = [], bad = [];
    const lineAt = h ? box.y1 + off + tier * gap : box.x0 - off - tier * gap, from = h ? box.y1 : box.x0;
    let svg = h ? seg(pts[0], lineAt, pts[n - 1], lineAt) : seg(lineAt, pts[0], lineAt, pts[n - 1]);
    placed.push(h ? thin(pts[0], lineAt, pts[n - 1], lineAt) : thin(lineAt, pts[0], lineAt, pts[n - 1]));
    for (const p of pts) {
      svg += (h ? seg(p, from + fs * 0.4, p, lineAt + fs * 0.6) : seg(from - fs * 0.4, p, lineAt - fs * 0.6, p)) + (h ? tick(p, lineAt) : tick(lineAt, p));
      placed.push(h ? thin(p, from, p, lineAt + fs * 0.6) : thin(from, p, lineAt - fs * 0.6, p));
    }
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1], s = String(Math.round(b - a)), len = textLen(s, fs);
      let ok = false;
      // candidates: row 0 in the segment, row 1 with leader, and (overall only) just past either end
      for (const [row, shift] of [[0, 0], [1, 0], ...(loose ? [[0, 1], [0, -1]] : [])]) {
        if (row === 0 && !shift && len > b - a - fs * 0.2) continue;
        const d0 = fs * (0.7 + row * 1.1), mid = shift ? (shift > 0 ? b + len / 2 + fs * 0.3 : a - len / 2 - fs * 0.3) : (a + b) / 2;
        const r = h ? { x0: mid - len / 2, x1: mid + len / 2, y0: lineAt + d0, y1: lineAt + d0 + fs } : { x0: lineAt - d0 - fs, x1: lineAt - d0, y0: mid - len / 2, y1: mid + len / 2 };
        const leader = row ? (h ? thin(mid, lineAt, mid, r.y0) : thin(r.x1, mid, lineAt, mid)) : null;
        if ((canvas && (r.x0 < canvas.x0 || r.y0 < canvas.y0 || r.x1 > canvas.x1 || r.y1 > canvas.y1)) || placed.some((o) => hit(infl(r, cl), o)) || (leader && placed.some((o) => hit(leader, o)))) continue;
        placed.push(r); labels.push(r);
        if (leader) { placed.push(leader); svg += h ? seg(mid, lineAt, mid, r.y0, ' stroke-dasharray="3 3"') : seg(lineAt, mid, r.x1, mid, ' stroke-dasharray="3 3"'); }
        svg += h ? text(s, mid, r.y1 - fs * 0.2, false, r) : text(s, r.x1 - fs * 0.2, mid, true, r);
        ok = true;
        break;
      }
      if (!ok) bad.push(i);
    }
    return { svg, labels, bad };
  };
  // chain (tier 0) + overall (next tier); heal the chain until every label has a slot
  const axisRun = (axis, all) => {
    let pts = all.length > 2 && all.length <= MAX_BREAKS ? [...all] : [all[0], all[all.length - 1]];
    const lim = [all[0], all[all.length - 1]];
    for (;;) {
      const placed = [...obstacles];
      let out = '', labels = [];
      let tier = 0;
      if (pts.length > 2) {
        const c = run(axis, pts, 0, placed);
        if (c.bad.length) { const i = c.bad[0]; pts.splice(i > 0 ? i : i + 1, 1); continue; }
        out += c.svg; labels = c.labels; tier = 1;
      }
      const o = run(axis, lim, tier, placed, true);
      return { svg: out + o.svg, labels: [...labels, ...o.labels], omitted: o.bad.length, merged: all.length - pts.length };
    }
  };
  const H = skipH ? { svg: '', labels: [], omitted: 0, merged: 0 } : axisRun('h', bx), V = axisRun('v', by);
  return { svg: H.svg + V.svg, labels: [...H.labels, ...V.labels], omitted: H.omitted + V.omitted, merged: H.merged + V.merged };
}
