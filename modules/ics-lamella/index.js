import { Builder } from '../../core/geometry/parts.js';
import { num, bool, sel, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const BT = 18;
const schema = { groups: [
  group('size', 'Panel', [num('W', 'Lebar', 2400, 600, 6000, 100), num('H', 'Tinggi', 2700, 600, 4000, 100), bool('back', 'Papan dasar', true)]),
  group('slat', 'Lamel', [num('sw', 'Lebar lamel', 40, 20, 100, 5), num('gap', 'Celah', 30, 10, 100, 5), num('st', 'Tebal lamel', 30, 15, 60, 5), sel('dir', 'Arah', 'v', [['v', 'Vertikal'], ['h', 'Horizontal']]), sel('prof', 'Profil', 'datar', [['datar', 'Persegi'], ['bulat', 'Bulat']])]),
] };

function generate(p) {
  const b = new Builder(), { W, H, sw, gap, st } = p, hw = W / 2, vert = p.dir === 'v', span = vert ? W : H, n = Math.max(1, Math.floor((span + gap) / (sw + gap))), used = n * sw + (n - 1) * gap, a0 = -used / 2;
  if (p.back) b.box('Papan dasar', 'Panel', 'mdf', [-hw, hw], [0, H], [-BT, 0]);
  for (let i = 0; i < n; i++) {
    const c = a0 + i * (sw + gap);
    if (p.prof === 'bulat' && vert) b.cyl('Lamel', 'Lamel', 'kayu', Math.min(sw, st), [0, H], c + sw / 2, Math.min(sw, st) / 2);
    else if (vert) b.box('Lamel', 'Lamel', 'kayu', [c, c + sw], [0, H], [0, st]);
    else b.box('Lamel', 'Lamel', 'kayu', [-W / 2, W / 2], [H / 2 + c, H / 2 + c + sw], [0, st]);
  }
  return b.parts;
}

export default {
  id: 'ics-lamella', layer: 'A-WALL', name: 'ICS-Lamella', code: 'LML', phase: 'F10', description: 'Panel dinding lamel kayu di atas papan dasar: lebar, celah, arah, profil.',
  icon: '<path d="M4 3v18M8 3v18M12 3v18M16 3v18M20 3v18"/>',
  schema,
  presets: [
    { name: 'Lamel vertikal 2,4 m', params: {} },
    { name: 'Lamel horizontal', params: { dir: 'h', sw: 60, gap: 20 } },
    { name: 'Lamel bulat rapat', params: { prof: 'bulat', sw: 40, gap: 10 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Jumlah lamel', value: String(Math.max(1, Math.floor(((p.dir === 'v' ? p.W : p.H) + p.gap) / (p.sw + p.gap)))) }],
};
