import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('open', 'Bukaan', [num('W', 'Lebar bukaan', 3000, 2000, 6000, 100), num('H', 'Tinggi bukaan', 2800, 2000, 4500, 100), num('open', 'Posisi buka (%)', 0, 0, 90, 5)]),
  group('door', 'Pintu', [num('sh', 'Tinggi bilah', 75, 60, 110, 5), bool('motor', 'Motor penggerak', true), bool('lintel', 'Tampilkan dinding atas', true)]),
] };

function generate(p) {
  const b = new Builder(), { W, H, sh } = p, y0 = (H * p.open) / 100, X = W / 2;
  if (p.lintel) b.box('Dinding atas', 'Dinding', 'dinding', [-X - 200, X + 200], [H + 350, H + 800], [-150, 100]);
  for (const s of [-1, 1]) b.box('Rel samping', 'Rel', 'besi', s < 0 ? [-X - 60, -X] : [X, X + 60], [0, H], [-40, 60]);
  const n = Math.max(1, Math.floor((H - y0 - 40) / sh));
  for (let i = 0; i < n; i++) b.box('Bilah pintu', 'Pintu', 'logam', [-X, X], [y0 + 40 + i * ((H - y0 - 40) / n) + 1, y0 + 40 + (i + 1) * ((H - y0 - 40) / n) - 1], [0, 20]);
  b.box('Bilah bawah', 'Pintu', 'besi', [-X, X], [y0, y0 + 40], [-10, 30]);
  b.cyl('Drum gulungan', 'Gulungan', 'logam', 250, [-X - 80, X + 80], 0, 0, [0, 0, 90]).pos[1] = H + 175;
  for (const s of [-1, 1]) b.box('Bracket drum', 'Gulungan', 'besi', s < 0 ? [-X - 80, -X - 60] : [X + 60, X + 80], [H + 20, H + 330], [-170, 170]);
  if (p.motor) b.box('Motor', 'Gulungan', 'hardware', [X + 80, X + 280], [H + 90, H + 260], [-85, 85]);
  return b.parts;
}

export default {
  id: 'ics-rolling', layer: 'A-DOOR', name: 'ICS-Rolling', code: 'RLD', phase: 'F8', description: 'Rolling door gudang/garasi: bilah, rel, drum gulungan, motor, posisi buka.',
  icon: '<path d="M3 4h18M5 4v16M19 4v16M5 8h14M5 11h14M5 14h14M5 17h14"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Rolling door garasi 3 m', params: {} },
    { name: 'Rolling door gudang 5 m (separuh buka)', params: { W: 5000, H: 3500, open: 50 } },
    { name: 'Rolling door ruko manual', params: { W: 3500, H: 3000, motor: false, lintel: false } },
  ],
  generate,
  envelope: (p) => ({ x: [-p.W / 2 - (p.lintel ? 200 : 80), p.W / 2 + (p.motor ? 280 : p.lintel ? 200 : 80)], y: [0, p.H + (p.lintel ? 800 : 330)], z: [-170, 170] }),
  info: (p) => [{ label: 'Jumlah bilah', value: String(generate(p).filter((q) => q.name === 'Bilah pintu').length) }, { label: 'Luas pintu', value: `${((p.W * p.H) / 1e6).toFixed(1)} m²` }],
};
