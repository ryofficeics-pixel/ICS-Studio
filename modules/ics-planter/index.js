import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 60;
const schema = { groups: [
  group('size', 'Bak', [num('L', 'Panjang', 1200, 600, 3000, 100), num('D', 'Kedalaman total', 600, 300, 1500, 50), num('H', 'Tinggi tingkat tertinggi', 450, 300, 900, 50)]),
  group('opt', 'Susunan', [num('nt', 'Jumlah tingkat', 1, 1, 3, 1), bool('trel', 'Rambatan (trellis)', false)]),
] };

function generate(p) {
  const b = new Builder(), { L, D, H, nt, trel } = p, hl = L / 2, dd = D / nt, hi = (i) => (H * (i + 1)) / nt;
  for (let i = 0; i < nt; i++) {
    const zf = D / 2 - i * dd, zb = zf - dd, h = hi(i);
    b.box('Dinding depan', 'Bak', 'beton', [-hl, hl], [0, h], [zf - T, zf]);
    for (const s of [-1, 1]) b.box('Dinding samping', 'Bak', 'beton', s < 0 ? [-hl, -hl + T] : [hl - T, hl], [0, h], [zb, zf - T]);
    b.box('Tanah', 'Isi', 'default', [-hl + T, hl - T], [0, h - 50], [zb, zf - T]);
  }
  b.box('Dinding belakang', 'Bak', 'beton', [-hl, hl], [0, H], [-D / 2 - T, -D / 2]);
  if (trel) {
    const zt = -D / 2 - T - 20;
    for (const s of [-1, 1]) b.box('Tiang trellis', 'Trellis', 'besi', [s * (hl - T) - 15, s * (hl - T) + 15], [0, H + 1500], [zt - 15, zt + 15]);
    for (let k = 1; k <= 4; k++) b.box('Kawat trellis', 'Trellis', 'logam', [-hl + T + 15, hl - T - 15], [H + k * 300 - 10, H + k * 300 + 10], [zt - 10, zt + 10]);
  }
  return b.parts;
}

export default {
  id: 'ics-planter', layer: 'L-PLNT', name: 'ICS-Planter', code: 'PLN', phase: 'F10', description: 'Bak tanaman beton: satu bak atau bertingkat teras, trellis opsional.',
  icon: '<path d="M5 12h14l-2 9H7zM12 12V5M9 8c0-3 3-3 3-3M15 8c0-3-3-3-3-3"/>',
  schema,
  presets: [
    { name: 'Bak tanaman 1,2 m', params: {} },
    { name: 'Bak bertingkat 3 teras', params: { nt: 3, D: 1200, H: 600, L: 1800 } },
    { name: 'Bak dengan trellis', params: { trel: true, L: 1500 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Kedalaman per tingkat', value: `${Math.round(p.D / p.nt)} mm` }],
};
