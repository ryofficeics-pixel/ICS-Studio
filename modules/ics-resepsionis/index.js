import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group, openP } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 18, PL = 80, LD = 300, WH = 750;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 2400, 1200, 4800, 100), num('D', 'Kedalaman', 800, 650, 1200, 50), num('H', 'Tinggi meja tamu', 1100, 1000, 1200, 50)]),
  group('opt', 'Opsi', [bool('ped', 'Laci di sisi staf', true), bool('led', 'Strip lampu bawah meja tamu', true), openP('Buka laci')]),
] };

function generate(p) {
  const b = new Builder(), { W, D, H } = p, hw = W / 2, x0 = -hw + T, x1 = hw - T, zf = D / 2 - T, zb = D / 2 - LD;
  b.box('Fasad depan', 'Rangka', 'hpl', [-hw, hw], [PL, H], [zf, D / 2]);
  for (const s of [-1, 1]) b.box('Sisi', 'Rangka', 'mdf', s < 0 ? [-hw, x0] : [x1, hw], [PL, H], [-D / 2, zf]);
  b.box('Plint', 'Rangka', 'mdf', [x0, x1], [0, PL], [-D / 2 + 30, zf - 30]);
  b.box('Meja tamu', 'Meja', 'batu', [x0, x1], [H - 30, H], [zb, zf]);
  b.box('Dinding meja tamu', 'Rangka', 'mdf', [x0, x1], [WH, H - 30], [zb, zb + T]);
  b.box('Meja kerja', 'Meja', 'hpl', [x0, x1], [WH - 30, WH], [-D / 2, zb]);
  if (p.led) b.box('Strip lampu', 'Lampu', 'lampu', [x0 + 50, x1 - 50], [H - 40, H - 30], [zb + 20, zb + 40]);
  if (p.ped) {
    const px = [x1 - 450, x1];
    b.box('Badan laci', 'Laci', 'mdf', px, [PL, WH - 30], [-D / 2 + T, zb]);
    const i0 = b.parts.length, pull = (p.open / 100) * 350;
    for (let k = 0; k < 3; k++) b.box('Muka laci', 'Laci', 'hpl', [px[0] + 10, px[1] - 10], [PL + 10 + k * 205, PL + 10 + k * 205 + 200], [-D / 2, -D / 2 + T]);
    if (pull) {
      b.slide(i0, [0, 0, -pull]); // fronts only; the trays go in afterwards, between front and carcass
      for (let k = 0; k < 3; k++) b.box('Kotak laci', 'Laci', 'mdf', [px[0] + 30, px[1] - 30], [PL + 30 + k * 205, PL + 30 + k * 205 + 100], [-D / 2 + T - pull, -D / 2 + T]);
    }
  }
  return b.parts;
}

export default {
  id: 'ics-resepsionis', layer: 'A-FURN', name: 'ICS-Resepsionis', code: 'RSP', phase: 'F10', description: 'Meja resepsionis dua tingkat: meja tamu tinggi, meja kerja staf, laci.',
  icon: '<path d="M3 9h18v3H3zM5 12v8M19 12v8M7 9V5h10v4"/>',
  schema,
  presets: [
    { name: 'Resepsionis 2,4 m', params: {} },
    { name: 'Resepsionis kecil', params: { W: 1500, D: 700, ped: false } },
    { name: 'Resepsionis lobi 4 m', params: { W: 4000, D: 1000, H: 1150 } },
  ],
  generate, motion: 'open',
  envelope: envOf(generate),
  info: (p) => [{ label: 'Panjang meja tamu', value: `${p.W} mm` }],
};
