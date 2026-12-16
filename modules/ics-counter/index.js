import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 18, OVH = 300, SEAT = 750;
const schema = { groups: [
  group('size', 'Counter', [num('W', 'Panjang', 3000, 1200, 6000, 100), num('D', 'Kedalaman badan', 600, 450, 800, 50), num('H', 'Tinggi', 1050, 900, 1150, 50), sel('fs', 'Muka depan', 'rata', [['rata', 'Panel rata'], ['lamel', 'Lamel vertikal']])]),
  group('stool', 'Bangku', [num('n', 'Jumlah bangku', 4, 0, 10, 1)]),
] };

function generate(p) {
  const b = new Builder(), { W, D, H, n } = p, hw = W / 2, x0 = -hw + T, x1 = hw - T, zf = D / 2;
  b.box('Dinding belakang', 'Badan', 'mdf', [-hw, hw], [0, H - 40], [-zf, -zf + T]);
  for (const s of [-1, 1]) b.box('Sisi', 'Badan', 'mdf', s < 0 ? [-hw, x0] : [x1, hw], [0, H - 40], [-zf + T, zf - T]);
  b.box('Dasar', 'Badan', 'mdf', [x0, x1], [0, T], [-zf + T, zf - T]);
  if (p.fs === 'rata') b.box('Muka depan', 'Badan', 'hpl', [-hw, hw], [0, H - 40], [zf - T, zf]);
  else {
    const n2 = Math.floor(W / 60), pw = W / n2;
    for (let i = 0; i < n2; i++) b.box('Lamel depan', 'Badan', 'kayu', [-hw + i * pw + 5, -hw + (i + 1) * pw - 5], [0, H - 40], [zf - T, zf]);
  }
  b.box('Top counter', 'Top', 'batu', [-hw - 20, hw + 20], [H - 40, H], [-zf - 20, zf + OVH]);
  b.box('Footrest', 'Footrest', 'logam', [-hw, hw], [180, 220], [zf + 100, zf + 140]);
  for (const s of [-1, 1]) b.box('Tiang footrest', 'Footrest', 'logam', s < 0 ? [-hw, -hw + 40] : [hw - 40, hw], [0, 180], [zf + 100, zf + 140]);
  for (let i = 0; i < n; i++) {
    const x = -hw + ((i + 0.5) * W) / n, z = zf + OVH + 100;
    b.cyl('Alas bangku', 'Bangku', 'logam', 350, [0, 20], x, z);
    b.cyl('Tiang bangku', 'Bangku', 'logam', 50, [20, SEAT - 40], x, z);
    b.cyl('Dudukan bangku', 'Bangku', 'busa', 350, [SEAT - 40, SEAT], x, z);
  }
  return b.parts;
}

export default {
  id: 'ics-counter', layer: 'A-FURN', name: 'ICS-Counter', code: 'CTR', phase: 'F10', description: 'Counter bar atau kafe: badan, top batu menjorok, footrest, bangku tinggi.',
  icon: '<path d="M3 8h18M5 8v10M19 8v10M8 21v-5M16 21v-5M6 16h4M14 16h4"/>',
  schema,
  presets: [
    { name: 'Counter kafe 3 m, 4 bangku', params: {} },
    { name: 'Bar lamel 4,5 m', params: { W: 4500, fs: 'lamel', n: 6 } },
    { name: 'Counter kecil tanpa bangku', params: { W: 1500, n: 0 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Jarak antar bangku', value: p.n ? `${Math.round(p.W / p.n)} mm` : '-' }],
};
