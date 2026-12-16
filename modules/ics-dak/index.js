import { Builder, bounds } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';
import { designSlab } from '../../core/struct/design.js';
import { LIVE } from '../../core/struct/code.js';
import { slabParts, MUTU, COVERS, LIVES, NOTE } from '../_lib/struct.js';

const schema = { groups: [
  group('span', 'Bentang dan tumpuan', [
    num('lx', 'Bentang arah x', 3000, 1000, 8000, 100), num('ly', 'Bentang arah z', 4000, 1000, 8000, 100),
    sel('support', 'Kondisi tepi', 'dua', [['sederhana', 'Sederhana'], ['satu', 'Menerus satu sisi'], ['dua', 'Menerus semua sisi']]),
  ]),
  group('load', 'Beban dan tebal', [
    sel('fungsi', 'Fungsi ruang', 'hunian', LIVES), num('finish', 'Beban mati tambahan (spesi, keramik, plafon, MEP)', 1.5, 0, 5, 0.1, 'kN/m²'),
    num('minT', 'Tebal minimum (0 = otomatis)', 0, 0, 400, 10), bool('roof', 'Dak atap (tebal minimum 100)', false),
  ]),
  group('reinf', 'Penulangan', [bool('mesh', 'Pakai wiremesh untuk tulangan bawah', false)]),
  { ...MUTU, params: [...MUTU.params, COVERS(20)] },
] };

const design = (p) => designSlab({ lx: p.lx, ly: p.ly, support: p.support, live: LIVE[p.fungsi], finish: p.finish, minT: p.minT, roof: p.roof, cover: +p.cover, mesh: p.mesh, fc: +p.fc, fy: +p.fy });
function generate(p) {
  const B = new Builder(), des = design(p);
  if (des.failed) { const c = B.box('Dak', 'Beton', 'beton', [0, p.lx], [0, Math.max(120, p.minT)], [0, p.ly]); c.fw = 0; return B.parts; }
  if (p.mesh && !des.mesh) des.meshFail = true;
  slabParts(B, des, { mk: 'P', label: 'Dak' });
  return B.parts;
}
const envelope = (p) => { const b = bounds(generate(p)); return { x: [b.min[0], b.max[0]], y: [b.min[1], b.max[1]], z: [b.min[2], b.max[2]] }; };

export default {
  id: 'ics-dak', layer: 'S-SLAB', name: 'ICS-Dak', code: 'DAK', phase: 'F9', description: 'Dak/pelat lantai adaptif: bentang dan beban menentukan tebal, jarak besi, besi tumpuan, atau wiremesh.',
  icon: '<path d="M3 10h18v4H3zM3 14l3 4M9 14l3 4M15 14l3 4"/>',
  schema, presets: [
    { name: 'Dak 3 × 4 m (hunian)', params: {} },
    { name: 'Dak wiremesh 3 × 3 m', params: { lx: 3000, ly: 3000, mesh: true } },
    { name: 'Dak satu arah 2 × 6 m', params: { lx: 2000, ly: 6000 } },
    { name: 'Dak tebal 200 mm', params: { minT: 200 } },
    { name: 'Dak toko 5 × 6 m', params: { lx: 5000, ly: 6000, fungsi: 'publik' } },
    { name: 'Dak atap 3 × 3 m', params: { lx: 3000, ly: 3000, roof: true, fungsi: 'atap', finish: 1 } },
  ],
  generate, envelope, structural: true, design,
  info(p) {
    const d = design(p);
    if (d.failed) return [{ label: 'Status', value: 'Perlu insinyur: dak otomatis tidak cukup', ok: false }];
    const r = (s) => `D${s.dia}-${s.s}`;
    const out = [{ label: 'Tebal', value: `${d.t} mm (${d.oneWay ? 'satu arah' : 'dua arah'}, ly/lx = ${d.beta.toFixed(2)})` }, { label: 'Bawah arah pendek', value: d.mesh ? d.mesh.label : r(d.X) }, { label: 'Bawah arah panjang', value: d.mesh ? d.mesh.label : r(d.Y) }, { label: 'Atas tumpuan', value: `${r(d.Xn)}${d.Yn ? ' / ' + r(d.Yn) : ''}` }, { label: 'Beban terfaktor', value: `${d.wu.toFixed(2)} kN/m²` }];
    for (const w of d.warn) out.push({ label: 'Peringatan', value: w, ok: false });
    return [...out, { label: 'Catatan', value: NOTE }];
  },
};
