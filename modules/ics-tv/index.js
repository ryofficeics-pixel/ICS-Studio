import { Builder, swingDeg } from '../../core/geometry/parts.js';
import { num, bool, group, openP } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 18, MM = 25.4;
const schema = { groups: [
  group('wall', 'Panel dinding', [num('w', 'Lebar panel', 2600, 1800, 4000, 100), num('H', 'Tinggi panel', 2400, 1800, 2800, 100), bool('shelf', 'Rak apung di samping TV', true)]),
  group('tv', 'Televisi', [num('tv', 'Ukuran TV (inci)', 55, 32, 85, 1)]),
  group('cab', 'Kabinet', [num('fh', 'Tinggi melayang dari lantai', 250, 100, 400, 10), num('ch', 'Tinggi kabinet', 350, 250, 500, 10), num('d', 'Kedalaman', 400, 300, 500, 10), num('n', 'Jumlah pintu', 3, 2, 5, 1), openP()]),
] };

const tvSize = (p) => [p.tv * MM * 0.8716, p.tv * MM * 0.4903];
function generate(p) {
  const b = new Builder(), { fh, ch, d, n } = p, [tw, th] = tvSize(p), tvb = fh + ch + 150;
  const we = Math.max(p.w, tw + 400), He = Math.max(p.H, tvb + th + 200), W = we / 2, D = d / 2;
  b.box('Panel dinding', 'Panel', 'mdf', [-W, W], [0, He], [-D - T, -D]);
  b.box('Dasar kabinet', 'Kabinet', 'mdf', [-W, W], [fh, fh + T], [-D, D]);
  b.box('Atap kabinet', 'Kabinet', 'mdf', [-W, W], [fh + ch - T, fh + ch], [-D, D]);
  const iw = we - 2 * T, dw = (iw - (n - 1) * T) / n, y0 = fh + T, y1 = fh + ch - T;
  b.box('Sisi kabinet', 'Kabinet', 'mdf', [-W, -W + T], [y0, y1], [-D, D]);
  b.box('Sisi kabinet', 'Kabinet', 'mdf', [W - T, W], [y0, y1], [-D, D]);
  for (let i = 0; i < n; i++) {
    const xa = -W + T + i * (dw + T);
    if (i < n - 1) b.box('Sekat', 'Kabinet', 'mdf', [xa + dw, xa + dw + T], [y0, y1], [-D, D]);
    const i0 = b.parts.length;
    b.box('Pintu', 'Pintu', 'hpl', [xa + 1.5, xa + dw - 1.5 + (i < n - 1 ? T : 0)], [y0 + 1.5, y1 - 1.5], [D, D + T]);
    b.box('Handle', 'Handle', 'hardware', [xa + dw - 20 + (i < n - 1 ? T : 0), xa + dw - 5 + (i < n - 1 ? T : 0)], [y1 - 160, y1 - 40], [D + T, D + T + 15]);
    if (p.open) b.turn(i0, xa + 1.5 + T / 2, D + T / 2, -swingDeg(p.open)); // all leaves hinge on the left
  }
  b.box('Televisi', 'TV', 'besi', [-tw / 2, tw / 2], [tvb, tvb + th], [-D, -D + 50]);
  const side = (we - tw) / 2;
  if (p.shelf && side >= 400) for (const s of [-1, 1]) {
    const x0 = tw / 2 + 100, x1 = W - 100;
    b.box('Rak apung', 'Rak', 'multipleks', s < 0 ? [-x1, -x0] : [x0, x1], [tvb + th / 2, tvb + th / 2 + 30], [-D, -D + 200]);
  }
  return b.parts;
}

export default {
  id: 'ics-tv', name: 'ICS-TV', code: 'TVU', phase: 'F7', description: 'Backdrop TV: panel dinding, kabinet melayang berpintu, TV menempel, rak apung.',
  icon: '<path d="M3 4h18v11H3zM8 19h8M12 15v4M3 21h18"/>',
  schema,
  presets: [
    { name: 'TV 55" dengan rak', params: {} },
    { name: 'TV 75" kabinet panjang', params: { tv: 75, w: 3400, n: 4 } },
    { name: 'TV 32" kamar', params: { tv: 32, w: 1800, n: 2, shelf: false } },
  ],
  generate, motion: 'open',
  envelope: envOf(generate),
  info: (p) => { const [w, h] = tvSize(p); return [{ label: 'Ukuran layar TV', value: `${Math.round(w)} x ${Math.round(h)} mm` }]; },
};
