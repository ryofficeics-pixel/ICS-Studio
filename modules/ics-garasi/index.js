import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const RAD = Math.PI / 180;
const schema = { groups: [
  group('open', 'Bukaan', [num('W', 'Lebar bukaan', 3000, 2400, 5500, 100), num('H', 'Tinggi bukaan', 2200, 2000, 3000, 100), num('open', 'Posisi buka (%)', 0, 0, 100, 5)]),
  group('door', 'Pintu lipat (sectional)', [num('n', 'Jumlah panel', 5, 4, 7, 1), bool('win', 'Panel jendela kaca (baris ke-3)', true), bool('spring', 'Pegas torsi di atas', true)]),
] };

function generate(p) {
  const b = new Builder(), { W, H, n } = p, X = W / 2, ph = H / n, T = H + 200;
  for (const s of [-1, 1]) {
    b.box('Rel vertikal', 'Rel', 'besi', s < 0 ? [-X - 60, -X - 10] : [X + 10, X + 60], [0, H], [-30, 30]);
    b.box('Rel horizontal', 'Rel', 'besi', s < 0 ? [-X - 60, -X - 10] : [X + 10, X + 60], [H + 20, H + 70], [-T, 30]);
  }
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * ph + (p.open / 100) * H, glass = p.win && i === 2, mt = glass ? 'kaca' : 'logam';
    if (u + ph / 2 <= H + 0.01) b.box(`Panel ${i + 1}`, 'Panel', mt, [-X, X], [u - ph / 2 + 1, u + ph / 2 - 1], [0, 40]);
    else if (u - ph / 2 >= H - 0.01) b.box(`Panel ${i + 1}`, 'Panel', mt, [-X, X], [H + 80, H + 120], [-(u - H) - ph / 2 + 1, -(u - H) + ph / 2 - 1]);
    else { const a = Math.min(1, (u + ph / 2 - H) / ph) * 45; b.rot(`Panel ${i + 1}`, 'Panel', mt, W, ph - 2, 40, [0, H - (ph / 4) * Math.cos(a * RAD) + 40, -(ph / 4) * Math.sin(a * RAD)], [a, 0, 0]); }
  }
  if (p.spring) b.cyl('Pegas torsi', 'Mekanik', 'hardware', 80, [-X, X], 0, -60, [0, 0, 90]).pos[1] = H + 120;
  return b.parts;
}

export default {
  id: 'ics-garasi', layer: 'A-DOOR', name: 'ICS-Garasi', code: 'GRS', phase: 'F9', description: 'Pintu garasi lipat sectional: panel, rel vertikal dan horizontal, pegas, posisi buka.',
  icon: '<path d="M3 21V8l9-5 9 5v13M6 12h12M6 15h12M6 18h12"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Garasi 1 mobil (tertutup)', params: {} },
    { name: 'Garasi 2 mobil setengah buka', params: { W: 4800, H: 2300, open: 50, n: 6 } },
    { name: 'Garasi terbuka penuh', params: { open: 100 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Tinggi panel', value: `${Math.round(p.H / p.n)} mm` }, { label: 'Panjang rel horizontal', value: `${p.H + 200} mm` }],
};
