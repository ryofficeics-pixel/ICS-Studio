import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group, openP } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const LEG = 100, BR = 60;
const schema = { groups: [
  group('tank', 'Tandon', [num('td', 'Diameter tandon', 1200, 800, 2500, 50), num('th', 'Tinggi tandon', 1800, 1000, 3000, 100)]),
  group('tower', 'Menara', [num('H', 'Tinggi menara', 6000, 3000, 12000, 500), num('lv', 'Jumlah ikatan horizontal', 3, 1, 5, 1), bool('ladder', 'Tangga monyet', true), openP('Buka tutup tandon')]),
] };

function generate(p) {
  const b = new Builder(), { td, th, H, lv } = p, sq = td + 200, S = sq / 2, I = S - LEG / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('Kaki menara', 'Menara', 'besi', [sx * S - LEG / 2, sx * S + LEG / 2], [0, H], [sz * S - LEG / 2, sz * S + LEG / 2]);
  const ys = Array.from({ length: lv }, (_, i) => (H * (i + 1)) / (lv + 1)), edges = [0, ...ys, H - 150];
  for (const y of ys) for (const s of [-1, 1]) {
    b.box('Ikatan x', 'Ikatan', 'besi', [-I, I], [y - BR / 2, y + BR / 2], [s * S - BR / 2, s * S + BR / 2]);
    b.box('Ikatan z', 'Ikatan', 'besi', [s * S - BR / 2, s * S + BR / 2], [y - BR / 2, y + BR / 2], [-I, I]);
  }
  for (let i = 0; i + 1 < edges.length; i++) for (const s of [-1, 1]) {
    b.member('Diagonal x', 'Ikatan', 'besi', [-I, edges[i] + BR, s * S], [I, edges[i + 1] - BR, s * S], 30, 30);
    b.member('Diagonal z', 'Ikatan', 'besi', [s * S, edges[i] + BR, -I], [s * S, edges[i + 1] - BR, I], 30, 30);
  }
  b.box('Platform', 'Platform', 'besi', [-S - 100, S + 100], [H, H + 20], [-S - 100, S + 100]);
  b.cyl('Tandon', 'Tandon', 'default', td, [H + 20, H + 20 + th]);
  const i0 = b.parts.length;
  b.cyl('Tutup tandon', 'Tandon', 'hardware', 350, [H + 20 + th, H + 40 + th]);
  b.slide(i0, [(p.open / 100) * td * 0.6, (p.open / 100) * 120, 0]);
  b.cyl('Pipa isi', 'Pipa', 'logam', 50, [0, H + 20], 0, 0);
  b.cyl('Pipa keluar', 'Pipa', 'logam', 50, [0, H + 220], S + 60, 0);
  if (p.ladder) {
    const zl = S + 180;
    for (const x of [-200, 200]) b.box('Rel tangga', 'Tangga', 'besi', [x - 20, x + 20], [0, H + 800], [zl - 20, zl + 20]);
    for (let y = 300; y < H + 700; y += 300) b.box('Anak tangga monyet', 'Tangga', 'besi', [-180, 180], [y - 10, y + 10], [zl - 10, zl + 10]);
  }
  return b.parts;
}

export default {
  id: 'ics-tandon', layer: 'P-TANK', name: 'ICS-Tandon', code: 'TDN', phase: 'F9', description: 'Tandon air di menara baja: kaki, ikatan, diagonal, platform, tangga, pipa.',
  icon: '<path d="M7 3h10v7H7zM7 10l-2 11M17 10l2 11M6 15h12M12 10v11"/>',
  schema,
  presets: [
    { name: 'Tandon 2000 L, menara 6 m', params: {} },
    { name: 'Tandon besar menara 9 m', params: { td: 1800, th: 2500, H: 9000, lv: 4 } },
    { name: 'Tandon rumah menara 4 m', params: { td: 900, th: 1500, H: 4000, lv: 2, ladder: false } },
  ],
  generate, motion: 'open',
  envelope: envOf(generate),
  info: (p) => [{ label: 'Kapasitas tandon', value: `${Math.round((Math.PI / 4) * (p.td / 1000) ** 2 * (p.th / 1000) * 1000)} liter` }],
};
