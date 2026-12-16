// Bar bending schedule and structural take-off from parts[]: pembesian, 12 m stock plan, bendrat, wiremesh, bekisting, beton.
import { kgPerM } from './code.js';

export const STOCK = 12000;
export const BENDRAT_PER_KG = 0.015; // shortcut: 1.5% of rebar mass (rule of thumb), replace with project tie spacing count
export const PLY = [1220, 2440];
const r1 = (v) => Math.round(v * 10) / 10;
const segs = (pts) => pts.slice(1).map((q, i) => r1(Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1], q[2] - pts[i][2])));

// First-fit-decreasing cut plan: returns { stock, waste (mm), pieces over STOCK }
export function cutPlan(lengths, stock = STOCK) {
  const bins = [], over = [];
  for (const l of [...lengths].sort((a, b) => b - a)) {
    if (l > stock) { over.push(l); continue; }
    const b = bins.find((x) => x.left >= l - 1e-9);
    if (b) b.left -= l; else bins.push({ left: stock - l });
  }
  return { stock: bins.length, waste: bins.reduce((a, b) => a + b.left, 0), over: over.length };
}

export function structSchedule(parts) {
  const map = new Map(), dia = new Map(), each = [];
  let conc = 0, fw = 0;
  const meshes = [];
  for (const p of parts) {
    if (p.shape === 'bar' && p.material === 'tulangan') {
      const len = Math.round(p.len), key = [p.mark, p.dia, len, p.type].join('|');
      let r = map.get(key);
      if (!r) { r = { mark: p.mark, name: p.name.replace(/^\S+\s/, ''), type: p.type, dia: p.dia, len, segs: segs(p.pts), qty: 0 }; map.set(key, r); }
      r.qty += p.qty;
      const d = dia.get(p.dia) || { dia: p.dia, qty: 0, len: 0, lens: [] };
      d.qty += p.qty; d.len += len * p.qty;
      for (let i = 0; i < p.qty; i++) d.lens.push(len);
      dia.set(p.dia, d);
    } else if (p.material === 'beton') {
      conc += (p.w * p.h * p.d * p.qty) / 1e9;
      fw += (p.fw || 0) * p.qty / 1e6;
      if (p.mesh) meshes.push(p.mesh);
    }
  }
  const bbs = [...map.values()].sort((a, b) => a.mark.localeCompare(b.mark, 'id', { numeric: true }) || b.dia - a.dia || b.len - a.len)
    .map((r) => ({ ...r, total: r.len * r.qty / 1000, kgEach: r.len / 1000 * kgPerM(r.dia), kg: r.len * r.qty / 1000 * kgPerM(r.dia) }));
  const rekap = [...dia.values()].sort((a, b) => a.dia - b.dia).map((d) => {
    const cp = cutPlan(d.lens), kg = d.len / 1000 * kgPerM(d.dia);
    return { dia: d.dia, qty: d.qty, meter: d.len / 1000, kg, stock: cp.stock, stockKg: cp.stock * STOCK / 1000 * kgPerM(d.dia), waste: cp.waste / 1000, over: cp.over };
  });
  const kgBar = rekap.reduce((a, r) => a + r.kg, 0);
  const mesh = meshes.reduce((a, m) => a + (m.sheets || 0), 0);
  return {
    bbs, rekap, kgBar, bendrat: kgBar * BENDRAT_PER_KG, mesh: meshes.map((m) => ({ ...m })), meshSheets: mesh,
    beton: conc, bekisting: fw, plywood: Math.ceil(fw / ((PLY[0] * PLY[1]) / 1e6) * 1.1 - 1e-9),
    rasio: conc ? kgBar / conc : 0,
  };
}

export function structTables(s) {
  const bbs = [['Tanda', 'Nama', 'Bentuk', 'Ø (mm)', 'Segmen (mm)', 'Panjang/batang (mm)', 'Jumlah', 'Total (m)', 'Berat (kg)'],
    ...s.bbs.map((r) => [r.mark, r.name, r.type, r.dia, r.segs.join(' / '), r.len, r.qty, +r.total.toFixed(2), +r.kg.toFixed(2)]),
    ['', 'TOTAL', '', '', '', '', s.bbs.reduce((a, r) => a + r.qty, 0), '', +s.kgBar.toFixed(2)]];
  const rekap = [['Ø (mm)', 'Jumlah potong', 'Total (m)', 'Berat (kg)', 'Batang 12 m', 'Sisa potong (m)', 'Melebihi 12 m'],
    ...s.rekap.map((r) => [r.dia, r.qty, +r.meter.toFixed(2), +r.kg.toFixed(2), r.stock, +r.waste.toFixed(2), r.over])];
  const other = [['Item', 'Satuan', 'Jumlah', 'Catatan'],
    ['Beton', 'm3', +s.beton.toFixed(3), `rasio besi ${s.rasio.toFixed(0)} kg/m3`],
    ['Bekisting (luas kontak)', 'm2', +s.bekisting.toFixed(2), `multipleks 1220x2440 ~ ${s.plywood} lembar (+10%)`],
    ['Kawat bendrat', 'kg', +s.bendrat.toFixed(2), `${BENDRAT_PER_KG * 100}% dari berat besi (asumsi)`],
    ...(s.mesh.length ? [['Wiremesh', 'lembar', s.meshSheets, s.mesh.map((m) => `${m.label} x${m.sheets}`).join('; ')]] : [])];
  return { bbs, rekap, other };
}
