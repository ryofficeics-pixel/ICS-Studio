import { Builder } from '../../core/geometry/parts.js';
import { num, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const LS = 40, SW = 60, SG = 15, ST = 25;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Panjang', 1500, 800, 3000, 50), num('D', 'Kedalaman dudukan', 500, 380, 600, 10), num('SH', 'Tinggi dudukan', 450, 380, 500, 10), num('BA', 'Tinggi sandaran dari dudukan', 400, 300, 600, 10)]),
  group('back', 'Sandaran', [num('nb', 'Jumlah papan sandaran', 4, 2, 6, 1)]),
] };

function generate(p) {
  const b = new Builder(), { W, D, SH, BA, nb } = p, BH = SH + BA, hw = W / 2, zr = -D / 2 + LS, ys = SH - ST, yb = ys - LS;
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -hw + 20 : hw - 20 - LS, xb = xa + LS;
    b.box('Kaki depan', 'Rangka', 'besi', [xa, xb], [0, yb], [D / 2 - LS, D / 2]);
    b.box('Kaki belakang', 'Rangka', 'besi', [xa, xb], [0, BH], [-D / 2, zr]);
    b.box('Rel dudukan', 'Rangka', 'besi', [xa, xb], [yb, ys], [zr, D / 2]);
  }
  const ns = Math.floor((D - LS + SG) / (SW + SG)), z0 = zr;
  for (let i = 0; i < ns; i++) {
    const za = z0 + i * (SW + SG), ze = Math.min(za + SW, D / 2);
    b.box('Papan dudukan', 'Dudukan', 'kayu', [-hw, hw], [ys, SH], [za, ze]);
  }
  const x0 = -hw + 20 + LS, x1 = hw - 20 - LS, y0 = SH + 80, y1 = BH - 20, bh = Math.min(80, (y1 - y0) / nb - 10);
  for (let i = 0; i < nb; i++) {
    const ya = nb === 1 ? y0 : y0 + (i * (y1 - y0 - bh)) / (nb - 1);
    b.box('Papan sandaran', 'Sandaran', 'kayu', [x0, x1], [ya, ya + bh], [-D / 2, -D / 2 + 25]);
  }
  return b.parts;
}

export default {
  id: 'ics-bangku', layer: 'A-FURN', name: 'ICS-Bangku', code: 'BNK', phase: 'F10', description: 'Bangku taman: rangka besi, papan dudukan dan sandaran kayu.',
  icon: '<path d="M4 11h16M5 11v7M19 11v7M4 6h16v3H4z"/>',
  schema,
  presets: [
    { name: 'Bangku taman 1,5 m', params: {} },
    { name: 'Bangku panjang 2,4 m', params: { W: 2400, nb: 5 } },
    { name: 'Bangku kecil teras', params: { W: 1000, D: 420, SH: 420, BA: 330, nb: 3 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Papan dudukan', value: String(Math.floor((p.D - LS + SG) / (SW + SG))) }],
};
