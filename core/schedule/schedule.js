import { mat } from '../schema/materials.js';
import { sortedDims, areaM2, volumeM3, measure } from '../geometry/parts.js';

// Group identical parts (same name, size, material) into cut-list rows; sizes sorted longest first.
export function buildSchedule(parts) {
  const map = new Map();
  for (const p of parts) {
    const dims = (p.shape === 'bar' ? [p.len, p.dia, p.dia] : sortedDims(p)).map((v) => Math.round(v * 10) / 10);
    const key = [p.name, p.group, dims.join('x'), p.material, p.shape || ''].join('|');
    let r = map.get(key);
    if (!r) {
      r = { name: p.name, group: p.group, dims, material: p.material, materialLabel: mat(p.material).label, qty: 0, area: 0, volume: 0, measureUnit: mat(p.material).unit, measure: 0 };
      map.set(key, r);
    }
    const kind = mat(p.material).kind;
    r.qty += p.qty;
    if (kind !== 'piece') { r.area += areaM2(p) * p.qty; r.volume += volumeM3(p) * p.qty; }
    r.measure += measure(p).value;
  }
  const rows = [...map.values()].map((r, i) => ({ no: i + 1, ...r }));
  const totals = rows.reduce((t, r) => ({ qty: t.qty + r.qty, area: t.area + r.area, volume: t.volume + r.volume }), { qty: 0, area: 0, volume: 0 });
  return { rows, totals };
}

const f = (v, n) => (Number.isInteger(v) && n === 0 ? String(v) : v.toFixed(n));

// 2D array (header + rows + total) shared by CSV and XLSX.
export function scheduleTable(sch) {
  const head = ['No', 'Nama', 'Grup', 'Panjang (mm)', 'Lebar (mm)', 'Tebal (mm)', 'Qty', 'Material', 'Luas (m2)', 'Volume (m3)'];
  const rows = sch.rows.map((r) => [r.no, r.name, r.group, r.dims[0], r.dims[1], r.dims[2], r.qty, r.materialLabel, +r.area.toFixed(4), +r.volume.toFixed(5)]);
  rows.push(['', 'TOTAL', '', '', '', '', sch.totals.qty, '', +sch.totals.area.toFixed(4), +sch.totals.volume.toFixed(5)]);
  return [head, ...rows];
}

export function toCSV(table) {
  const q = (v) => (/[",\n;]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return '﻿' + table.map((r) => r.map(q).join(',')).join('\r\n') + '\r\n';
}

export { f as fmt };
