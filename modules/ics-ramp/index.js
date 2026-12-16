import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 150, RH = 1000, DEG = 180 / Math.PI;
const schema = { groups: [
  group('ramp', 'Ramp', [num('rise', 'Beda tinggi', 600, 150, 1200, 50), sel('ratio', 'Kemiringan', '12', [['12', '1:12 (disarankan)'], ['10', '1:10'], ['8', '1:8 (curam)']]), num('W', 'Lebar jalur', 1200, 900, 2000, 100), num('ld', 'Panjang bordes atas', 1500, 1200, 2000, 100)]),
] };

function generate(p) {
  const b = new Builder(), { rise, W, ld } = p, r = Number(p.ratio), L = rise * r, th = Math.atan2(rise, L), s = Math.sin(th), c = Math.cos(th), Ls = Math.hypot(L, rise), hw = W / 2;
  b.rot('Pelat ramp', 'Ramp', 'beton', Ls, T, W, [L / 2 + (s * T) / 2, rise / 2 - (c * T) / 2, 0], [0, 0, th * DEG]);
  b.box('Bordes atas', 'Ramp', 'beton', [L, L + ld], [rise - T, rise], [-hw, hw]);
  const np = Math.ceil(L / 1200) + 1;
  for (const sz of [-1, 1]) {
    const zc = sz * (hw - 50);
    b.rot('Kerb', 'Kerb', 'beton', Ls, 100, 100, [L / 2 - s * 50, rise / 2 + c * 50, zc], [0, 0, th * DEG]);
    for (let i = 0; i < np; i++) {
      const x = (i * L) / (np - 1), y = (x * rise) / L + 100;
      b.box('Tiang railing', 'Railing', 'logam', [x - 25, x + 25], [y, y + RH], [zc - 25, zc + 25]);
    }
    b.member('Railing atas', 'Railing', 'logam', [0, 100 + RH, zc], [L, rise + 100 + RH, zc], 40, 40);
    b.box('Tiang bordes', 'Railing', 'logam', [L + ld - 50, L + ld], [rise, rise + RH], [zc - 25, zc + 25]);
    b.member('Railing bordes', 'Railing', 'logam', [L + 25, rise + 100 + RH, zc], [L + ld - 50, rise + 100 + RH, zc], 40, 40);
  }
  return b.parts;
}

export default {
  id: 'ics-ramp', layer: 'A-ACCS', name: 'ICS-Ramp', code: 'RMP', phase: 'F10', description: 'Ramp akses: pelat miring beton, bordes atas, kerb, railing. Panjang dari beda tinggi dan kemiringan.',
  icon: '<path d="M3 19h18M3 19L17 9v10M17 9h4"/>',
  schema,
  presets: [
    { name: 'Ramp 60 cm, 1:12', params: {} },
    { name: 'Ramp teras 30 cm, 1:10', params: { rise: 300, ratio: '10' } },
    { name: 'Ramp 1,2 m lebar 1,5 m', params: { rise: 1200, W: 1500 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Panjang ramp (horizontal)', value: `${p.rise * Number(p.ratio)} mm` }, { label: 'Kemiringan', value: `${(100 / Number(p.ratio)).toFixed(1)} %` }],
};
