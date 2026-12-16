import { Builder } from '../../core/geometry/parts.js';
import { num, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const DK = 18, JH = 100, PS = 80, SK = 12, SPAN = 1200, TD = 300;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 6000, 2400, 12000, 100), num('D', 'Kedalaman', 3000, 1800, 8000, 100), num('H', 'Tinggi panggung', 800, 300, 1200, 50)]),
  group('step', 'Tangga depan', [num('ns', 'Jumlah anak tangga (termasuk lantai panggung)', 4, 2, 6, 1), num('sw', 'Lebar tangga', 1200, 800, 2400, 100)]),
] };

function generate(p) {
  const b = new Builder(), { W, D, H, ns, sw } = p, hw = W / 2, hd = D / 2, nx = Math.max(1, Math.ceil((W - 2 * PS) / SPAN)), nz = Math.max(1, Math.ceil((D - 2 * PS) / SPAN)), yj = H - DK - JH;
  b.box('Lantai panggung', 'Dek', 'multipleks', [-hw, hw], [H - DK, H], [-hd, hd]);
  for (let k = 0; k <= nz; k++) {
    const z = -hd + 60 + (k * (D - 120)) / nz;
    b.box('Balok melintang', 'Rangka', 'besi', [-hw + 20, hw - 20], [yj, H - DK], [z - 25, z + 25]);
    for (let i = 0; i <= nx; i++) {
      const x = -hw + 60 + (i * (W - 120)) / nx;
      b.box('Kaki', 'Rangka', 'besi', [x - PS / 2, x + PS / 2], [0, yj], [z - PS / 2, z + PS / 2]);
    }
  }
  b.box('Skirting depan', 'Skirting', 'mdf', [-hw, hw], [0, H - DK], [hd, hd + SK]);
  b.box('Skirting belakang', 'Skirting', 'mdf', [-hw, hw], [0, H - DK], [-hd - SK, -hd]);
  for (const s of [-1, 1]) b.box('Skirting samping', 'Skirting', 'mdf', s < 0 ? [-hw - SK, -hw] : [hw, hw + SK], [0, H - DK], [-hd - SK, hd + SK]);
  const riser = H / ns;
  for (let i = 1; i < ns; i++) b.box('Anak tangga', 'Tangga', 'kayu', [-sw / 2, sw / 2], [0, H - i * riser], [hd + SK + (i - 1) * TD, hd + SK + i * TD]);
  return b.parts;
}

export default {
  id: 'ics-panggung', layer: 'A-FLOR', name: 'ICS-Panggung', code: 'PGG', phase: 'F10', description: 'Panggung modular: kaki dan balok besi, dek multipleks, skirting, tangga depan.',
  icon: '<path d="M3 10h18v3H3zM5 13v6M19 13v6M12 13v6M3 19h18"/>',
  schema,
  presets: [
    { name: 'Panggung 6 x 3 m', params: {} },
    { name: 'Panggung kecil 3 x 2 m', params: { W: 3000, D: 2000, H: 400, ns: 2, sw: 1000 } },
    { name: 'Panggung besar 10 x 5 m', params: { W: 10000, D: 5000, H: 1000, ns: 5 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Tinggi anak tangga', value: `${Math.round(p.H / p.ns)} mm` }, { label: 'Luas dek', value: `${((p.W * p.D) / 1e6).toFixed(1)} m²` }],
};
