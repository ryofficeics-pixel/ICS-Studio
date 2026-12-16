// 2D views from parts[]: projects every part's 8 corners and draws the convex hull.
import { corners, bounds } from '../geometry/parts.js';
import { mat } from '../schema/materials.js';
import { sectionLayout } from './section.js';
import { OFF, GAP, dimensions, breaks, tierCount, textLen, TW } from './dims.js';

export const SECTION_VIEWS = { sectMid: 'Potongan tengah', sectEnd: 'Potongan tumpuan' };
export const VIEWS = { front: 'Depan', side: 'Samping kiri', top: 'Atas / denah', iso: 'Isometrik', axon: 'Aksonometri' };
// Sheet choices for SVG / print / PDF export.
export const SHEETS = {
  ortho: { label: 'Tampak ortogonal (depan, samping, atas)', views: ['front', 'side', 'top'] },
  iso: { label: 'Isometrik', views: ['iso'] },
  axon: { label: 'Aksonometri (denah 45°, tinggi vertikal)', views: ['axon'] },
  struct: { label: 'Struktur (depan, potongan tengah, potongan tumpuan)', views: ['front', 'sectMid', 'sectEnd'], structural: true },
  all: { label: 'Semua (ortogonal + isometrik + aksonometri)', views: ['front', 'side', 'top', 'iso', 'axon'] },
};
const C = Math.SQRT1_2, PITCH = Math.atan(Math.SQRT1_2); // 35.264°: true isometric
// screen u/v from world x,y,z ; depth: larger = nearer to the viewer
const PROJ = {
  front: ([x, y, z]) => [x, -y, z],
  side: ([x, y, z]) => [z, -y, -x],
  top: ([x, y, z]) => [x, z, y],
  // yaw 45°; zr larger = nearer. iso tilts by PITCH, axon = plan-oblique (plan at true scale, heights vertical).
  iso: ([x, y, z]) => { const zr = C * (z - x); return [C * (x + z), -(y * Math.cos(PITCH) - zr * Math.sin(PITCH)), zr * Math.cos(PITCH) + y * Math.sin(PITCH)]; },
  axon: ([x, y, z]) => { const zr = C * (z - x); return [C * (x + z), zr - y, zr + y]; },
};

function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

const r1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Returns {items:[{id,poly,color}], box:{x0,y0,x1,y1}} in mm screen coordinates.
export function project(parts, view = 'front') {
  const f = PROJ[view];
  const items = parts.map((p) => {
    const pts = corners(p).map(f);
    return { id: p.id, name: p.name, material: p.material, poly: hull(pts.map(([u, v]) => [u, v])), depth: pts.reduce((s, q) => s + q[2], 0) / pts.length };
  }).sort((a, b) => a.depth - b.depth);
  const all = items.flatMap((i) => i.poly);
  const xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
  return { items, box: { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } };
}

// Layout + SVG. Returns { svg, vb, box, labels (text rects), title (rect), omitted, polys (body polygons) }.
export function viewLayout(parts, view = 'front', { width = 800, dims = true, title = '', axis = 'x' } = {}) {
  if (view === 'sectMid' || view === 'sectEnd') return sectionLayout(parts, { axis, frac: view === 'sectMid' ? 0.5 : 0.06, title, width });
  if (view === 'iso' || view === 'axon') dims = false; // shortcut: no dimension lines on skewed views, size is in the schedule
  const solid = parts.filter((p) => p.shape !== 'bar'), bars = parts.filter((p) => p.shape === 'bar');
  const { items, box } = project(solid, view);
  const w = box.x1 - box.x0, h = box.y1 - box.y0, big = Math.max(w, h);
  const fs = big / 38, sw = big / 600;
  const bx = breaks(items.flatMap((i) => i.poly.map((q) => q[0]))), by = breaks(items.flatMap((i) => i.poly.map((q) => q[1])));
  const tiers = dims ? Math.max(tierCount(bx.length), tierCount(by.length)) : 0;
  const mL = dims ? fs * (OFF + tiers * GAP + 1.6) : fs, mB = mL, mR = fs * 1.5, band = fs * 3.2;
  const vb = [box.x0 - mL, box.y0 - band, w + mL + mR, h + band + mB];
  const f = PROJ[view], ghost = bars.length ? 0.12 : null;
  const body = items.map((i) => {
    const pts = i.poly.map(([u, v]) => `${r1(u)},${r1(v)}`).join(' ');
    return `<polygon data-part="${esc(i.id)}" points="${pts}" fill="${mat(i.material).color}" fill-opacity="${ghost ?? (mat(i.material).alpha ? 0.4 : 0.92)}" stroke="#2b3138" stroke-width="${sw}" stroke-linejoin="round"><title>${esc(i.name)}</title></polygon>`;
  }).join('') + bars.map((p) => `<polyline data-bar="${esc(p.mark || '')}" points="${p.path.map((q) => f(q)).map(([u, v]) => `${r1(u)},${r1(v)}`).join(' ')}" fill="none" stroke="${mat(p.material).color}" stroke-width="${r1(Math.max(p.dia, sw * 0.8))}" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
  let d = '', labels = [], omitted = 0;
  if (dims) {
    const r = dimensions({ box, bx, by, fs, sw, canvas: { x0: vb[0], y0: vb[1] + band, x1: vb[0] + vb[2], y1: vb[1] + vb[3] } });
    d = r.svg; labels = r.labels; omitted = r.omitted;
  }
  let tfs = Math.min(fs * 1.2, (vb[2] - 2 * fs) / (Math.max(1, (title + ' · mm').length) * TW * 1.04));
  const tt = title ? `${esc(title)} · mm` : '';
  const trect = title ? { x0: vb[0] + fs, y0: vb[1] + fs * 0.4, x1: vb[0] + fs + textLen(title + ' · mm', tfs), y1: vb[1] + fs * 0.4 + tfs * 1.2 } : null;
  const cap = title ? `<text x="${r1(vb[0] + fs)}" y="${r1(trect.y0 + tfs)}" font-size="${r1(tfs)}" fill="#1c2329" font-family="sans-serif" font-weight="600" data-title="1">${tt}</text>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r1).join(' ')}" width="${width}" height="${Math.round((width * vb[3]) / vb[2])}" data-view="${view}">${body}${d}${cap}</svg>`;
  return { fs, svg, vb, box, labels, title: trect, omitted, polys: items.map((i) => i.poly), bars: bars.map((p) => p.path.map(f)) };
}

export const viewSVG = (parts, view, o) => viewLayout(parts, view, o).svg;

// One sheet with all three views side by side (for SVG export / print).
export function sheetSVG(parts, title = '', vs = SHEETS.ortho.views, opts = {}) {
  const W = vs.length > 3 ? 450 : 600, n = vs.length;
  const svgs = vs.map((v) => viewSVG(parts, v, { width: W, title: `${title} ${VIEWS[v] || SECTION_VIEWS[v]}`.trim(), ...opts }));
  const hs = svgs.map((s) => +s.match(/height="(\d+)"/)[1]);
  const H = Math.max(...hs);
  const inner = svgs.map((s, i) => s.replace('<svg ', `<svg x="${i * (W + 20)}" y="0" `)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n * (W + 20)} ${H}" width="${n * (W + 20)}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${inner}</svg>`;
}

export { bounds };
