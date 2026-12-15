import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const RAD = Math.PI / 180, COL = 100, RS = [50, 100], GH = 35, GAP = 800;
const schema = { groups: [
  group('dim', 'Dimensi', [num('w', 'Lebar (sepanjang x)', 5000, 3000, 8000, 100), num('d', 'Kedalaman', 5500, 2000, 8000, 100), num('h', 'Tinggi tiang depan', 2600, 2200, 3500, 50)]),
  group('roof', 'Atap', [num('a', 'Kemiringan (°)', 10, 5, 30, 1), num('oh', 'Overstek', 300, 0, 600, 50), sel('cover', 'Penutup', 'genteng', [['genteng', 'Spandek / metal'], ['kaca', 'Polikarbonat / kaca']])]),
] };

function generate(p) {
  const b = new Builder(), { w, d, h, oh } = p, tg = Math.tan(p.a * RAD), yb = h + d * tg;
  const nb = Math.ceil(w / 3500), xs = Array.from({ length: nb + 1 }, (_, i) => -w / 2 + COL / 2 + ((w - COL) * i) / nb);
  const zf = d / 2 - COL / 2, zb = -d / 2 + COL / 2;
  const roofY = (z) => h + (d / 2 - z) * tg; // underside of the rafter at z
  for (const x of xs) {
    b.box('Tiang depan', 'Tiang', 'besi', [x - COL / 2, x + COL / 2], [0, roofY(zf)], [zf - COL / 2, zf + COL / 2]);
    b.box('Tiang belakang', 'Tiang', 'besi', [x - COL / 2, x + COL / 2], [0, roofY(zb)], [zb - COL / 2, zb + COL / 2]);
    b.member('Kuda-kuda', 'Rangka', 'besi', [x, roofY(d / 2) + RS[1] / 2, d / 2], [x, roofY(-d / 2) + RS[1] / 2, -d / 2], RS[0], RS[1]);
  }
  const ng = Math.floor(d / GAP) + 1;
  for (let i = 0; i < ng; i++) {
    const z = -d / 2 + ((d - 40) * i) / (ng - 1) + 20;
    b.box('Gording', 'Gording', 'bajaringan', [-w / 2 - oh, w / 2 + oh], [roofY(z) + RS[1], roofY(z) + RS[1] + GH], [z - 20, z + 20]);
  }
  const len = (d + 2 * oh) / Math.cos(p.a * RAD);
  b.rot('Penutup atap', 'Penutup', p.cover, w + 2 * oh, 6, len, [0, roofY(0) + RS[1] + GH + 3, 0], [p.a, 0, 0]);
  return b.parts;
}

export default {
  id: 'ics-kanopi', layer: 'S-STEEL', name: 'ICS-Kanopi', code: 'KNP', phase: 'F7', description: 'Kanopi dan carport: tiang besi, kuda-kuda miring, gording, penutup.',
  icon: '<path d="M2 9l10-5 10 5M4 9v11M20 9v11M2 13h20"/>',
  schema,
  presets: [
    { name: 'Carport 2 mobil', params: {} },
    { name: 'Kanopi teras', params: { w: 4000, d: 2500, h: 2800, a: 8 } },
    { name: 'Kanopi polikarbonat', params: { w: 3200, d: 5000, cover: 'kaca', a: 12 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Tinggi depan / belakang', value: `${p.h} / ${Math.round(p.h + p.d * Math.tan(p.a * RAD))} mm` }, { label: 'Luas penutup', value: `${(((p.w + 2 * p.oh) * (p.d + 2 * p.oh)) / Math.cos(p.a * RAD) / 1e6).toFixed(1)} m²` }],
};
