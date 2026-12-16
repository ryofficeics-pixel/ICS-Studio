import { Builder, bounds } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';
import { designColumn } from '../../core/struct/design.js';
import { columnParts, MUTU, COVERS, NOTE } from '../_lib/struct.js';

const schema = { groups: [
  group('geo', 'Tinggi dan beban', [
    num('H', 'Tinggi kolom (lantai ke lantai)', 3500, 2000, 7000, 100), num('floors', 'Jumlah lantai yang dipikul', 2, 1, 10, 1, 'lantai'),
    num('areaM2', 'Luas pikul per lantai', 16, 4, 60, 1, 'm²'), num('qu', 'Beban terfaktor per lantai', 10, 6, 20, 1, 'kN/m²'),
    num('Pu', 'Gaya aksial terfaktor Pu (0 = otomatis)', 0, 0, 6000, 10, 'kN'),
  ]),
  group('size', 'Ukuran minimum', [num('minSide', 'Sisi minimum', 250, 150, 600, 50), sel('tie', 'Diameter sengkang', 10, [[8, 'Ø8 (praktis)'], [10, 'Ø10 (SNI 25.7.2.2)'], [12, 'Ø12']])]),
  { ...MUTU, params: [...MUTU.params, COVERS(40)] },
] };

const design = (p) => designColumn({ H: p.H, floors: p.floors, areaM2: p.areaM2, qu: p.qu, Pu: p.Pu, minSide: p.minSide, cover: +p.cover, tieDia: +p.tie, fc: +p.fc, fy: +p.fy });

function generate(p) {
  const B = new Builder(), des = design(p);
  if (des.failed) { const s = Math.max(p.minSide, 300), c = B.box('Kolom', 'Beton', 'beton', [-s / 2, s / 2], [0, p.H], [-s / 2, s / 2]); c.fw = 0; return B.parts; }
  columnParts(B, des, { mk: 'K', label: 'Kolom' });
  return B.parts;
}
const envelope = (p) => { const b = bounds(generate(p)); return { x: [b.min[0], b.max[0]], y: [b.min[1], b.max[1]], z: [b.min[2], b.max[2]] }; };

export default {
  id: 'ics-kolom', layer: 'S-COL', name: 'ICS-Kolom', code: 'KOL', phase: 'F9', description: 'Kolom beton adaptif: beban lantai dan tinggi menentukan sisi, jumlah besi, sengkang dan sambungan lewatan.',
  icon: '<path d="M8 3h8v18H8zM8 8h8M8 16h8"/>',
  schema, presets: [
    { name: 'Kolom 2 lantai (rumah tinggal)', params: {} },
    { name: 'Kolom praktis 15/15', params: { H: 3000, floors: 1, areaM2: 4, minSide: 150, tie: 8, qu: 8 } },
    { name: 'Kolom 4 lantai', params: { floors: 4, areaM2: 25, minSide: 300 } },
    { name: 'Kolom tinggi 6 m', params: { H: 6000, floors: 1, areaM2: 16 } },
    { name: 'Kolom 8 lantai', params: { floors: 8, areaM2: 36, H: 3600, fc: 30 } },
  ],
  generate, envelope, structural: true, sectionAxis: 'y', design,
  info(p) {
    const d = design(p);
    if (d.failed) return [{ label: 'Status', value: 'Perlu insinyur: kolom otomatis tidak cukup', ok: false }];
    const out = [{ label: 'Penampang', value: `${d.side} × ${d.side} mm` }, { label: 'Tulangan pokok', value: `${d.n}D${d.db} (ρ = ${(d.rho * 100).toFixed(2)} %)` }, { label: 'Sengkang', value: `D${d.tieDia}-${d.sO}/${d.sMid}, zona ujung ${Math.round(d.loLen)} mm` }, { label: 'Lewatan atas', value: `${d.lap} mm (tekan)` }, { label: 'Pu', value: `${d.Pu.toFixed(0)} kN` }];
    if (d.tieDia < 10) out.push({ label: 'Peringatan', value: 'Sengkang di bawah D10: kurang dari minimum SNI 2847 25.7.2.2, pakai hanya bila disetujui perencana', ok: false });
    for (const w of d.warn) out.push({ label: 'Peringatan', value: w, ok: false });
    return [...out, { label: 'Catatan', value: NOTE }];
  },
};
