// Sheet cutting estimate: shelf packing (first-fit decreasing) of board parts onto 1220x2440 sheets.
// shortcut: shelf heuristic (not optimal, typically within ~10-15% of best), swap for guillotine/MaxRects if yields matter.
import { sortedDims } from '../geometry/parts.js';

export const SHEET = [2440, 1220];
export const BOARD = new Set(['mdf', 'multipleks', 'hpl']);

export function nestSheets(parts, { sheet = SHEET, kerf = 3 } = {}) {
  const out = new Map();
  for (const p of parts) {
    if (!BOARD.has(p.material)) continue;
    const [a, b, t] = sortedDims(p);
    const key = `${p.material}|${t}`;
    const g = out.get(key) || { material: p.material, thickness: t, pieces: [], oversize: 0 };
    if (a > sheet[0] || b > sheet[1]) g.oversize += p.qty;
    else for (let i = 0; i < p.qty; i++) g.pieces.push([a + kerf, b + kerf]);
    out.set(key, g);
  }
  return [...out.values()].map((g) => {
    g.pieces.sort((x, y) => y[1] - x[1] || y[0] - x[0]);
    const sheets = [];
    for (const [l, w] of g.pieces) {
      let placed = false;
      for (const s of sheets) {
        const r = s.rows.find((q) => w <= q.h && q.used + l <= sheet[0]);
        if (r) { r.used += l; placed = true; break; }
        if (s.y + w <= sheet[1]) { s.rows.push({ h: w, used: l }); s.y += w; placed = true; break; }
      }
      if (!placed) sheets.push({ y: w, rows: [{ h: w, used: l }] });
    }
    const used = g.pieces.reduce((s, [l, w]) => s + l * w, 0);
    return { material: g.material, thickness: g.thickness, pieces: g.pieces.length, oversize: g.oversize, sheets: sheets.length, utilization: sheets.length ? used / (sheets.length * sheet[0] * sheet[1]) : 0 };
  });
}
