import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group, openP } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const schema = { groups: [
  group('tank', 'Tangki septic', [num('L', 'Panjang dalam', 2400, 1500, 4000, 100), num('W', 'Lebar dalam', 1200, 800, 2000, 100), num('D', 'Kedalaman dalam', 1500, 1200, 2200, 100), num('t', 'Tebal dinding', 150, 100, 200, 10), num('nc', 'Jumlah ruang', 2, 2, 3, 1)]),
  group('res', 'Peresapan', [bool('res', 'Bak peresapan', true), num('rl', 'Panjang bak resapan', 1500, 1000, 2500, 100), num('rw', 'Lebar bak resapan', 1200, 800, 2000, 100), openP('Geser tutup manhole')]),
] };

function generate(p) {
  const b = new Builder(), { L, W, D, t, nc } = p, X = L / 2, Z = W / 2;
  b.box('Dasar septic', 'Tangki', 'beton', [-X - t, X + t], [-D - t, -D], [-Z - t, Z + t]);
  for (const s of [-1, 1]) b.box('Dinding septic', 'Tangki', 'dinding', [-X - t, X + t], [-D, 0], s < 0 ? [-Z - t, -Z] : [Z, Z + t]);
  for (const s of [-1, 1]) b.box('Dinding ujung', 'Tangki', 'dinding', s < 0 ? [-X - t, -X] : [X, X + t], [-D, 0], [-Z, Z]);
  for (let i = 1; i < nc; i++) { const x = -X + (L * i) / nc; b.box('Sekat (lubang limpah di atas)', 'Sekat', 'dinding', [x - t / 2, x + t / 2], [-D, -300], [-Z, Z]); }
  b.box('Pelat penutup', 'Penutup', 'beton', [-X - t, X + t], [0, 100], [-Z - t, Z + t]);
  for (let i = 0; i < nc; i++) { const x = -X + (L * (i + 0.5)) / nc; const i0 = b.parts.length; b.cyl('Tutup manhole', 'Penutup', 'beton', 600, [100, 140], x, 0); b.slide(i0, [0, 0, (p.open / 100) * 800]); }
  b.cyl('Pipa masuk', 'Pipa', 'logam', 100, [-X - t - 300, -X + t], 0, 0, [0, 0, 90]).pos[1] = -400;
  b.cyl('Pipa keluar', 'Pipa', 'logam', 100, [X - t, X + t + 300], 0, 0, [0, 0, 90]).pos[1] = -500;
  b.cyl('Pipa udara', 'Pipa', 'logam', 75, [100, 1600], -X + 200, Z - 150);
  if (p.res) {
    const x0 = X + t + 300, rl = p.rl, rw = p.rw / 2, h = D;
    for (const s of [-1, 1]) b.box('Dinding resapan', 'Resapan', 'dinding', [x0, x0 + rl + 2 * t], [-h, 0], s < 0 ? [-rw - t, -rw] : [rw, rw + t]);
    for (const [a, c] of [[x0, x0 + t], [x0 + rl + t, x0 + rl + 2 * t]]) b.box('Dinding resapan', 'Resapan', 'dinding', [a, c], [-h, 0], [-rw, rw]);
    b.box('Kerikil resapan', 'Resapan', 'batu', [x0 + t, x0 + t + rl], [-h, -h * 0.4], [-rw, rw]);
    b.box('Pelat penutup resapan', 'Resapan', 'beton', [x0, x0 + rl + 2 * t], [0, 100], [-rw - t, rw + t]);
  }
  return b.parts;
}

export default {
  id: 'ics-septic', layer: 'P-TANK', name: 'ICS-Septic', code: 'SPT', phase: 'F8', description: 'Septic tank bata/beton dengan sekat, manhole, pipa, dan bak peresapan.',
  icon: '<path d="M3 9h18M5 9v11h14V9M10 9v8M14 5v4M12 5h4"/>',
  schema,
  presets: [
    { name: 'Septic rumah 2 ruang + resapan', params: {} },
    { name: 'Septic kantor 3 ruang', params: { L: 3600, W: 1600, D: 1800, nc: 3 } },
    { name: 'Septic tanpa resapan', params: { res: false } },
  ],
  generate, motion: 'open',
  envelope: envOf(generate),
  info: (p) => [{ label: 'Volume efektif tangki', value: `${((p.L * p.W * (p.D - 300)) / 1e9).toFixed(2)} m³` }],
};
