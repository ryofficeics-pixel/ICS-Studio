import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const PT = 4, SW = 60; // tread plate thickness, stringer width
const schema = { groups: [
  group('dim', 'Tangga', [num('H', 'Tinggi lantai ke lantai', 3200, 2000, 5000, 100), num('w', 'Lebar tangga', 1000, 800, 1600, 50), num('rt', 'Tinggi anak tangga target', 180, 150, 200, 5), num('g', 'Lebar injakan', 270, 230, 320, 5), bool('landing', 'Bordes di tengah', true)]),
  group('rail', 'Railing', [bool('rail', 'Railing dua sisi', true), num('rh', 'Tinggi railing', 1000, 900, 1100, 50)]),
] };

function flight(b, p, n, z0, y0, tag) {
  const r = p.H / Math.round(p.H / p.rt), g = p.g, w = p.w;
  for (let i = 1; i <= n; i++) b.box(`Injakan ${tag}`, 'Injakan', 'besi', [-w / 2 + SW, w / 2 - SW], [y0 + i * r - PT, y0 + i * r], [z0 - i * g, z0 - (i - 1) * g]);
  for (const s of [-1, 1]) b.member(`Balok miring ${tag}`, 'Balok', 'besi', [s * (w / 2 - SW / 2), y0 - 90, z0], [s * (w / 2 - SW / 2), y0 + n * r - 90, z0 - n * g], SW, 150);
  if (p.rail) for (const s of [-1, 1]) {
    const x = s * (w / 2 - 20);
    for (let i = 1; i <= n; i += 2) b.box(`Tiang railing ${tag}`, 'Railing', 'besi', [x - 20, x + 20], [y0 + i * r, y0 + i * r + p.rh], [z0 - i * g + g / 2 - 20, z0 - i * g + g / 2 + 20]);
    b.member(`Handrail ${tag}`, 'Railing', 'besi', [x, y0 + r + p.rh, z0 - g / 2], [x, y0 + n * r + p.rh, z0 - n * g + g / 2], 40, 40);
  }
}

function generate(p) {
  const b = new Builder(), N = Math.round(p.H / p.rt), r = p.H / N;
  if (p.landing && N >= 4) {
    const n1 = Math.floor(N / 2), n2 = N - n1, L = p.w, z1 = -n1 * p.g;
    flight(b, p, n1, 0, 0, 'bawah');
    b.box('Bordes', 'Bordes', 'besi', [-p.w / 2, p.w / 2], [n1 * r - PT, n1 * r], [z1 - L, z1]);
    flight(b, p, n2, z1 - L, n1 * r, 'atas');
  } else flight(b, p, N, 0, 0, 'tangga');
  return b.parts;
}

export default {
  id: 'ics-tangga', layer: 'A-STAIR', name: 'ICS-Tangga', code: 'TGB', phase: 'F8', description: 'Tangga baja: balok miring, injakan plat, bordes, railing pipa.',
  icon: '<path d="M3 21h5v-5h5v-5h5V6h3M3 21h18"/>',
  schema,
  presets: [
    { name: 'Tangga baja dengan bordes', params: {} },
    { name: 'Tangga lurus ke mezanin', params: { H: 2600, landing: false, w: 900 } },
    { name: 'Tangga pabrik 5 m', params: { H: 5000, w: 1200, landing: true, g: 250, rt: 190 } },
  ],
  generate,
  envelope: envOf(generate),
  info(p) {
    const N = Math.round(p.H / p.rt), r = p.H / N, v = 2 * r + p.g;
    return [{ label: 'Jumlah anak tangga', value: String(N) }, { label: 'Tinggi anak tangga', value: `${r.toFixed(1)} mm` }, { label: 'Rumus 2R+G (600–650)', value: `${v.toFixed(0)} mm`, ok: v >= 600 && v <= 650 }];
  },
};
