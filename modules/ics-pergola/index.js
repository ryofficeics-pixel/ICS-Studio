import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const PS = 100, BH = 150, RW = 60, RH = 80;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar (arah balok)', 4000, 2000, 8000, 100), num('D', 'Kedalaman', 3000, 2000, 6000, 100), num('H', 'Tinggi tiang', 2600, 2200, 3200, 100)]),
  group('opt', 'Rangka dan penutup', [num('bays', 'Jumlah bentang', 1, 1, 4, 1), num('sp', 'Jarak usuk', 400, 200, 800, 50), sel('cover', 'Penutup', 'none', [['none', 'Terbuka'], ['kaca', 'Kaca'], ['kayu', 'Papan kayu rapat']])]),
] };

function generate(p) {
  const b = new Builder(), { W, D, H, bays, sp } = p, hw = W / 2, hd = D / 2, yb = H + BH, ov = 300;
  for (let i = 0; i <= bays; i++) {
    const x = -hw + (i * W) / bays, xa = Math.min(Math.max(x - PS / 2, -hw), hw - PS);
    for (const s of [-1, 1]) b.box('Tiang', 'Tiang', 'kayu', [xa, xa + PS], [0, H], s < 0 ? [-hd - PS / 2, -hd + PS / 2] : [hd - PS / 2, hd + PS / 2]);
  }
  for (const s of [-1, 1]) b.box('Balok utama', 'Balok', 'kayu', [-hw - 100, hw + 100], [H, yb], [s * hd - PS / 2, s * hd + PS / 2]);
  const nr = Math.floor(W / sp);
  for (let i = 0; i <= nr; i++) {
    const x = -hw + (i * W) / nr;
    b.box('Usuk', 'Usuk', 'kayu', [x - RW / 2, x + RW / 2], [yb, yb + RH], [-hd - ov, hd + ov]);
  }
  if (p.cover === 'kaca') b.box('Penutup kaca', 'Penutup', 'kaca', [-hw, hw], [yb + RH, yb + RH + 8], [-hd - ov, hd + ov]);
  if (p.cover === 'kayu') b.box('Papan penutup', 'Penutup', 'kayu', [-hw, hw], [yb + RH, yb + RH + 20], [-hd - ov, hd + ov]);
  return b.parts;
}

export default {
  id: 'ics-pergola', layer: 'A-ROOF', name: 'ICS-Pergola', code: 'PRG', phase: 'F10', description: 'Pergola kayu: tiang, balok utama, usuk, penutup kaca atau papan.',
  icon: '<path d="M3 8h18M3 8v12M21 8v12M7 5v3M11 5v3M15 5v3M19 5v3"/>',
  schema,
  presets: [
    { name: 'Pergola teras 4 x 3 m', params: {} },
    { name: 'Pergola taman kaca', params: { W: 6000, bays: 2, cover: 'kaca' } },
    { name: 'Pergola rapat', params: { sp: 200, cover: 'kayu' } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Jumlah usuk', value: String(Math.floor(p.W / p.sp) + 1) }],
};
