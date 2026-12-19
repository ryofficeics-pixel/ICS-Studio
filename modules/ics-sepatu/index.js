import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 18, PL = 60;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 900, 500, 1800, 50), num('H', 'Tinggi', 1100, 500, 1600, 50), num('D', 'Kedalaman', 350, 250, 450, 10)]),
  group('opt', 'Isi', [num('nt', 'Jumlah tingkat', 3, 2, 8, 1), bool('doors', 'Pintu', true), bool('seat', 'Dudukan jok (bangku sepatu)', false), num('open', 'Sudut buka pintu', 0, 0, 110, 5, '°')]),
] };

function generate(p) {
  const b = new Builder(), { W, H, D, nt } = p, x0 = -W / 2 + T, x1 = W / 2 - T, base = PL + T, gap = (H - T - base) / nt;
  b.box('Sisi kiri', 'Rangka', 'mdf', [-W / 2, x0], [PL, H], [-D / 2, D / 2]);
  b.box('Sisi kanan', 'Rangka', 'mdf', [x1, W / 2], [PL, H], [-D / 2, D / 2]);
  b.box('Atap', 'Rangka', 'mdf', [x0, x1], [H - T, H], [-D / 2, D / 2]);
  b.box('Dasar', 'Rangka', 'mdf', [x0, x1], [PL, base], [-D / 2, D / 2]);
  b.box('Plint', 'Rangka', 'mdf', [x0, x1], [0, PL], [-D / 2 + 30, D / 2 - 30]);
  b.box('Belakang', 'Rangka', 'mdf', [x0, x1], [base, H - T], [-D / 2, -D / 2 + 6]);
  for (let k = 1; k < nt; k++) b.box('Rak sepatu', 'Isi', 'mdf', [x0, x1], [base + k * gap - T / 2, base + k * gap + T / 2], [-D / 2 + 6, D / 2]);
  if (p.doors) for (const s of [-1, 1]) {
    const a = s < 0 ? -W / 2 + 1 : 1, e = s < 0 ? -1 : W / 2 - 1;
    const px = s < 0 ? a + T / 2 : e - T / 2, f = s < 0 ? -p.open : p.open, hx = s < 0 ? e - 40 : a + 20;
    b.hinged('Pintu', 'Pintu', 'mdf', [a, e], [PL + 2, H - 2], [D / 2, D / 2 + T], px, D / 2 + T / 2, f);
    b.hinged('Handle', 'Pintu', 'hardware', [hx, hx + 20], [H / 2 - 60, H / 2 + 60], [D / 2 + T, D / 2 + T + 20], px, D / 2 + T / 2, f);
  }
  if (p.seat) b.box('Jok', 'Dudukan', 'busa', [-W / 2, W / 2], [H, H + 50], [-D / 2, D / 2]);
  return b.parts;
}

export default {
  id: 'ics-sepatu', layer: 'A-FURN', name: 'ICS-Sepatu', code: 'SPR', phase: 'F10', description: 'Rak atau bangku sepatu: tingkat, pintu, jok opsional.',
  icon: '<path d="M4 4h16v16H4zM4 9h16M4 14h16"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Rak sepatu 3 tingkat', params: {} },
    { name: 'Bangku sepatu', params: { W: 1200, H: 500, D: 350, nt: 2, seat: true } },
    { name: 'Lemari sepatu tinggi', params: { W: 1000, H: 1600, nt: 8 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Kapasitas', value: `${p.nt * Math.max(1, Math.floor((p.W - 36) / 250))} pasang` }],
};
