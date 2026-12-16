import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const WT = 30;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar dinding', 2400, 1000, 4800, 100), num('H', 'Tinggi dinding', 2400, 1000, 3600, 100), num('t', 'Tebal', 100, 80, 200, 10)]),
  group('pat', 'Pola', [num('bs', 'Ukuran lubang', 200, 200, 400, 50), sel('pat', 'Susunan', 'kotak', [['kotak', 'Kotak lurus'], ['selang', 'Selang-seling (bata)']])]),
] };

function generate(p) {
  const b = new Builder(), { W, H, t, bs } = p, hw = W / 2, cols = Math.max(1, Math.round(W / bs)), rows = Math.max(1, Math.round(H / bs)), pw = W / cols, ph = H / rows;
  for (let r = 0; r <= rows; r++) {
    const ya = Math.min(Math.max(r * ph - WT / 2, 0), H - WT);
    b.box('Rusuk horizontal', 'Roster', 'beton', [-hw, hw], [ya, ya + WT], [-t / 2, t / 2]);
  }
  for (let r = 0; r < rows; r++) {
    const y0 = r ? r * ph + WT / 2 : WT, y1 = r < rows - 1 ? (r + 1) * ph - WT / 2 : H - WT, off = p.pat === 'selang' && r % 2 ? pw / 2 : 0;
    for (const s of [-1, 1]) b.box('Rusuk tepi', 'Roster', 'beton', s < 0 ? [-hw, -hw + WT] : [hw - WT, hw], [y0, y1], [-t / 2, t / 2]);
    for (let c = 1; c < cols + (off ? 1 : 0); c++) {
      const x = -hw + c * pw - off;
      if (x - WT / 2 <= -hw + WT || x + WT / 2 >= hw - WT) continue;
      b.box('Rusuk vertikal', 'Roster', 'beton', [x - WT / 2, x + WT / 2], [y0, y1], [-t / 2, t / 2]);
    }
  }
  return b.parts;
}

export default {
  id: 'ics-roster', layer: 'A-WALL', name: 'ICS-Roster', code: 'RST', phase: 'F10', description: 'Dinding roster (kisi beton): rusuk horizontal dan vertikal, pola lurus atau selang-seling.',
  icon: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>',
  schema,
  presets: [
    { name: 'Roster lurus 2,4 x 2,4 m', params: {} },
    { name: 'Roster selang-seling', params: { pat: 'selang', bs: 250 } },
    { name: 'Roster pagar lebar', params: { W: 4800, H: 1500, bs: 300 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Jumlah lubang', value: `${Math.max(1, Math.round(p.W / p.bs))} x ${Math.max(1, Math.round(p.H / p.bs))}` }],
};
