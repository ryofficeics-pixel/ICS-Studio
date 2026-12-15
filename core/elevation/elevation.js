// 2D views from parts[]: projects every part's 8 corners and draws the convex hull.
import { corners, bounds } from '../geometry/parts.js';
import { mat } from '../schema/materials.js';

export const VIEWS = { front: 'Depan', side: 'Samping kiri', top: 'Atas / denah', iso: 'Isometrik', axon: 'Aksonometri' };
// Sheet choices for SVG / print / PDF export.
export const SHEETS = {
  ortho: { label: 'Tampak ortogonal (depan, samping, atas)', views: ['front', 'side', 'top'] },
  iso: { label: 'Isometrik', views: ['iso'] },
  axon: { label: 'Aksonometri (denah 45°, tinggi vertikal)', views: ['axon'] },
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

// Self-contained SVG string. opts: {width px, dims bool, title}
export function viewSVG(parts, view = 'front', { width = 800, dims = true, title = '' } = {}) {
  if (view === 'iso' || view === 'axon') dims = false; // shortcut: no dimension lines on skewed views, size is in the schedule
  const { items, box } = project(parts, view);
  const w = box.x1 - box.x0, h = box.y1 - box.y0;
  const m = Math.max(w, h) * 0.14 + 20; // margin (room for dimension lines)
  const fs = Math.max(w, h) / 38;
  const vb = [box.x0 - m, box.y0 - m, w + 2 * m, h + 2 * m];
  const sw = Math.max(w, h) / 600;
  const body = items.map((i) => {
    const pts = i.poly.map(([u, v]) => `${r1(u)},${r1(v)}`).join(' ');
    return `<polygon data-part="${esc(i.id)}" points="${pts}" fill="${mat(i.material).color}" fill-opacity="${mat(i.material).alpha ? 0.4 : 0.92}" stroke="#2b3138" stroke-width="${sw}" stroke-linejoin="round"><title>${esc(i.name)}</title></polygon>`;
  }).join('');
  const hz = view === 'front' ? 'Lebar' : view === 'side' ? 'Kedalaman' : 'Lebar';
  const vt = view === 'top' ? 'Kedalaman' : 'Tinggi';
  let d = '';
  if (dims) {
    const y = box.y1 + m * 0.5, x = box.x0 - m * 0.5, t = sw * 1.4;
    const line = (x1, y1, x2, y2) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="#0f766e" stroke-width="${t}"/>`;
    d = line(box.x0, y, box.x1, y) + line(box.x0, y - m * 0.12, box.x0, y + m * 0.12) + line(box.x1, y - m * 0.12, box.x1, y + m * 0.12) +
      line(x, box.y0, x, box.y1) + line(x - m * 0.12, box.y0, x + m * 0.12, box.y0) + line(x - m * 0.12, box.y1, x + m * 0.12, box.y1) +
      `<text x="${r1((box.x0 + box.x1) / 2)}" y="${r1(y - fs * 0.4)}" font-size="${r1(fs)}" text-anchor="middle" fill="#0f766e" font-family="sans-serif">${hz} ${Math.round(w)} mm</text>` +
      `<text transform="translate(${r1(x - fs * 0.4)} ${r1((box.y0 + box.y1) / 2)}) rotate(-90)" font-size="${r1(fs)}" text-anchor="middle" fill="#0f766e" font-family="sans-serif">${vt} ${Math.round(h)} mm</text>`;
  }
  const cap = title ? `<text x="${r1(vb[0] + fs)}" y="${r1(vb[1] + fs * 1.6)}" font-size="${r1(fs * 1.2)}" fill="#1c2329" font-family="sans-serif" font-weight="600">${esc(title)}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r1).join(' ')}" width="${width}" height="${Math.round((width * vb[3]) / vb[2])}" data-view="${view}">${body}${d}${cap}</svg>`;
}

// One sheet with all three views side by side (for SVG export / print).
export function sheetSVG(parts, title = '', vs = SHEETS.ortho.views) {
  const W = vs.length > 3 ? 450 : 600, n = vs.length;
  const svgs = vs.map((v) => viewSVG(parts, v, { width: W, title: `${title} ${VIEWS[v]}`.trim() }));
  const hs = svgs.map((s) => +s.match(/height="(\d+)"/)[1]);
  const H = Math.max(...hs);
  const inner = svgs.map((s, i) => s.replace('<svg ', `<svg x="${i * (W + 20)}" y="0" `)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n * (W + 20)} ${H}" width="${n * (W + 20)}" height="${H}"><rect width="100%" height="100%" fill="#fff"/>${inner}</svg>`;
}

export { bounds };
