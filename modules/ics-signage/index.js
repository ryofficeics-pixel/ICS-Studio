import { Builder } from '../../core/geometry/parts.js';
import { num, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const FR = 50, DP = 100;
const schema = { groups: [
  group('sign', 'Papan', [num('W', 'Lebar papan', 1200, 600, 3000, 100), num('bh', 'Tinggi papan', 1500, 600, 3000, 100), num('H', 'Tinggi total', 3000, 2000, 6000, 100)]),
  group('opt', 'Tiang dan lampu', [num('np', 'Jumlah tiang', 1, 1, 2, 1), num('spot', 'Lampu sorot', 2, 0, 4, 1)]),
] };

function generate(p) {
  const b = new Builder(), { W, H, np, spot } = p, bh = Math.min(p.bh, H - 800), hw = W / 2, y0 = H - bh, fw = Math.max(W * 0.7, 500);
  b.box('Pondasi', 'Pondasi', 'beton', [-fw / 2, fw / 2], [0, 300], [-300, 300]);
  const xs = np === 1 ? [0] : [-W / 4, W / 4];
  for (const x of xs) b.box('Tiang', 'Tiang', 'besi', [x - 75, x + 75], [300, y0], [-75, 75]);
  b.box('Rangka bawah', 'Papan', 'besi', [-hw, hw], [y0, y0 + FR], [-DP, DP]);
  b.box('Rangka atas', 'Papan', 'besi', [-hw, hw], [H - FR, H], [-DP, DP]);
  for (const s of [-1, 1]) b.box('Rangka samping', 'Papan', 'besi', s < 0 ? [-hw, -hw + FR] : [hw - FR, hw], [y0 + FR, H - FR], [-DP, DP]);
  b.box('Muka papan', 'Papan', 'hpl', [-hw + FR, hw - FR], [y0 + FR, H - FR], [DP - 6, DP]);
  b.box('Belakang papan', 'Papan', 'hpl', [-hw + FR, hw - FR], [y0 + FR, H - FR], [-DP, -DP + 6]);
  for (let i = 0; i < spot; i++) {
    const x = -hw + ((i + 0.5) * W) / spot;
    b.box('Lengan lampu', 'Lampu', 'logam', [x - 10, x + 10], [H, H + 30], [0, 400]);
    b.box('Lampu sorot', 'Lampu', 'lampu', [x - 40, x + 40], [H, H + 80], [400, 480]);
  }
  return b.parts;
}

export default {
  id: 'ics-signage', layer: 'A-SIGN', name: 'ICS-Signage', code: 'SGN', phase: 'F10', description: 'Papan nama berdiri (pylon): pondasi, tiang, rangka papan, lampu sorot.',
  icon: '<path d="M6 3h12v9H6zM12 12v9M8 21h8"/>',
  schema,
  presets: [
    { name: 'Pylon 1 tiang 3 m', params: {} },
    { name: 'Papan 2 tiang lebar', params: { W: 2400, bh: 1200, H: 3500, np: 2, spot: 3 } },
    { name: 'Papan kecil tanpa lampu', params: { W: 800, bh: 800, H: 2200, spot: 0 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Luas muka papan', value: `${((p.W * Math.min(p.bh, p.H - 800)) / 1e6).toFixed(2)} m²` }],
};
