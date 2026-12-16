import { Builder } from '../../core/geometry/parts.js';
import { num, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const PS = 40, BA = 40, BT = 25;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Panjang', 2400, 1200, 4800, 100), num('H', 'Tinggi', 2000, 1500, 2600, 50), num('D', 'Lebar rangka', 600, 400, 1000, 50)]),
  group('rail', 'Batang jemur', [num('nr', 'Jumlah batang', 4, 2, 8, 1)]),
] };

function generate(p) {
  const b = new Builder(), { W, H, D, nr } = p, hw = W / 2, hd = D / 2, nf = W > 2400 ? 3 : 2, xs = nf === 3 ? [-hw, 0, hw] : [-hw, hw];
  for (const x of xs) {
    const xa = Math.min(Math.max(x - 20, -hw), hw - 40);
    b.box('Kaki dasar', 'Rangka', 'besi', [xa, xa + 40], [0, BA], [-hd - 20, hd + 20]);
    b.box('Palang atas', 'Rangka', 'besi', [xa, xa + 40], [H - BA - BT, H - BT], [-hd - 20, hd + 20]);
    for (const s of [-1, 1]) b.box('Tiang', 'Rangka', 'besi', [xa, xa + 40], [BA, H - BA - BT], s < 0 ? [-hd - 20, -hd + 20] : [hd - 20, hd + 20]);
  }
  for (let i = 0; i < nr; i++) {
    const z = nr === 1 ? 0 : -hd + (i * D) / (nr - 1);
    b.box('Batang jemur', 'Batang', 'logam', [-hw, hw], [H - BT, H], [z - 12, z + 13]);
  }
  return b.parts;
}

export default {
  id: 'ics-jemuran', layer: 'A-FURN', name: 'ICS-Jemuran', code: 'JMR', phase: 'F10', description: 'Rangka jemuran baju: rangka besi, batang jemur, rangka tengah otomatis di atas 2,4 m.',
  icon: '<path d="M4 20V6M20 20V6M4 6h16M8 6v5M12 6v5M16 6v5"/>',
  schema,
  presets: [
    { name: 'Jemuran 2,4 m', params: {} },
    { name: 'Jemuran panjang 4 m', params: { W: 4000, nr: 6 } },
    { name: 'Jemuran balkon', params: { W: 1500, H: 1800, D: 450, nr: 3 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Panjang jemur total', value: `${((p.W * p.nr) / 1000).toFixed(1)} m` }],
};
