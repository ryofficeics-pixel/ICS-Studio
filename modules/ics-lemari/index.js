import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 18, PL = 80;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 1800, 800, 3600, 50), num('H', 'Tinggi', 2200, 1800, 2700, 50), num('D', 'Kedalaman', 600, 450, 700, 10)]),
  group('inside', 'Isi', [num('n', 'Jumlah pintu', 3, 1, 6, 1), num('nl', 'Laci (di bagian kiri)', 2, 0, 4, 1), num('ns', 'Rak', 2, 0, 3, 1), bool('rail', 'Batang gantung', true), num('open', 'Sudut buka pintu', 0, 0, 110, 5, '°')]),
] };

function generate(p) {
  const b = new Builder(), { W, H, D, n, nl, ns } = p, x0 = -W / 2 + T, x1 = W / 2 - T, iw = W - 2 * T, bw = iw / n, dw = W / n;
  for (const s of [-1, 1]) b.box('Sisi', 'Rangka', 'mdf', s < 0 ? [-W / 2, x0] : [x1, W / 2], [PL, H], [-D / 2, D / 2]);
  b.box('Atap', 'Rangka', 'mdf', [x0, x1], [H - T, H], [-D / 2, D / 2]);
  b.box('Dasar', 'Rangka', 'mdf', [x0, x1], [PL, PL + T], [-D / 2, D / 2]);
  b.box('Belakang', 'Rangka', 'mdf', [x0, x1], [PL + T, H - T], [-D / 2, -D / 2 + 6]);
  b.box('Plint', 'Rangka', 'mdf', [x0, x1], [0, PL], [-D / 2 + 50, D / 2 - 50]);
  for (let i = 0; i < n; i++) {
    const a = -W / 2 + i * dw + 1, e = a + dw - 2, hx = e - 60, px = a + T / 2, f = -p.open; // all leaves hinge on the left; pivot at the centre of the leaf end so an open leaf stays in its own bay
    b.hinged('Pintu', 'Pintu', 'mdf', [a, e], [PL + 2, H - 2], [D / 2, D / 2 + T], px, D / 2 + T / 2, f);
    b.hinged('Handle', 'Pintu', 'hardware', [hx, hx + 20], [1000, 1150], [D / 2 + T, D / 2 + T + 20], px, D / 2 + T / 2, f);
  }
  for (let k = 0; k < nl; k++) b.box('Laci', 'Isi', 'mdf', [x0 + 20, x0 + bw - 20], [PL + T + 4 + k * 204, PL + T + 4 + k * 204 + 200], [-D / 2 + 16, D / 2 - 30]);
  for (let k = 0; k < ns; k++) b.box('Rak', 'Isi', 'mdf', [x0, x1], [1000 + k * 150, 1000 + k * 150 + T], [-D / 2 + 6, D / 2 - 20]);
  if (p.rail) b.box('Batang gantung', 'Isi', 'logam', [x0, x1], [H - 200, H - 175], [-12, 13]);
  return b.parts;
}

export default {
  id: 'ics-lemari', layer: 'A-FURN', name: 'ICS-Lemari', code: 'LMR', phase: 'F10', description: 'Lemari pakaian: rangka, pintu, laci, rak, batang gantung.',
  icon: '<path d="M5 3h14v18H5zM12 3v18M9 11v2M15 11v2"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Lemari 3 pintu', params: {} },
    { name: 'Lemari 2 pintu kompak', params: { W: 1000, n: 2, nl: 0, ns: 1 } },
    { name: 'Lemari 6 pintu, 4 laci', params: { W: 3400, n: 6, nl: 4, H: 2600 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Lebar pintu', value: `${Math.round(p.W / p.n)} mm` }],
};
