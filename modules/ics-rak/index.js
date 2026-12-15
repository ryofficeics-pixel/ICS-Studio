import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';

const UP = 90, UD = 70, BH = 100, BT = 50, PH = 150;
const schema = { groups: [
  group('rack', 'Rak', [num('n', 'Jumlah bay', 3, 1, 6, 1), num('bw', 'Lebar bay', 2700, 2500, 3000, 100), num('d', 'Kedalaman', 1100, 1100, 1400, 50), num('lv', 'Jumlah level (termasuk lantai)', 3, 2, 6, 1), num('lh', 'Tinggi antar level', 1600, 1200, 2200, 100)]),
  group('load', 'Muatan', [bool('pallet', 'Tampilkan palet', true), bool('goods', 'Tampilkan barang di palet', true), bool('deck', 'Dek papan per level', false)]),
] };

function generate(p) {
  const b = new Builder(), { n, bw, d, lv, lh } = p, W = (n * bw) / 2, zu = d / 2 - UD / 2, top = lv * lh;
  const xs = Array.from({ length: n + 1 }, (_, i) => -W + i * bw);
  for (const x of xs) for (const z of [-zu, zu]) b.box('Tiang rak', 'Tiang', 'besi', [x - UP / 2, x + UP / 2], [0, top], [z - UD / 2, z + UD / 2]);
  for (let i = 0; i <= n; i++) b.member('Bracing frame', 'Bracing', 'besi', [xs[i], 150, -zu], [xs[i], top - 150, zu], 30, 30);
  for (let k = 1; k < lv; k++) {
    const yb = k * lh;
    for (let i = 0; i < n; i++) {
      for (const z of [-zu, zu]) b.box('Balok beam', 'Beam', 'besi', [xs[i] + UP / 2, xs[i + 1] - UP / 2], [yb - BH, yb], [z - BT / 2, z + BT / 2]);
      if (p.deck) b.box('Dek papan', 'Dek', 'multipleks', [xs[i] + UP / 2 + 20, xs[i + 1] - UP / 2 - 20], [yb, yb + 18], [-zu, zu]);
    }
  }
  for (let k = 0; k < lv; k++) {
    const yb = k === 0 ? 0 : k * lh + (p.deck ? 18 : 0);
    for (let i = 0; i < n && p.pallet; i++) for (const s of [-1, 1]) {
      const cx = (xs[i] + xs[i + 1]) / 2 + (s * bw) / 4;
      b.box('Palet kayu', 'Palet', 'kayu', [cx - 550, cx + 550], [yb, yb + PH], [-500, 500]);
      const gh = Math.min(900, lh - BH - PH - 150);
      if (p.goods && gh > 100) b.box('Barang', 'Barang', 'default', [cx - 510, cx + 510], [yb + PH, yb + PH + gh], [-460, 460]);
    }
  }
  return b.parts;
}

export default {
  id: 'ics-rak', layer: 'A-FURN', name: 'ICS-Rak', code: 'RKG', phase: 'F8', description: 'Rak gudang (pallet racking): tiang, beam, palet, barang, dek.',
  icon: '<path d="M3 3v18M21 3v18M3 8h18M3 14h18M6 8V5h5v3M13 14v-4h6v4"/>',
  schema,
  presets: [
    { name: 'Rak palet 3 bay x 3 level', params: {} },
    { name: 'Rak tinggi 5 level', params: { lv: 5, n: 2, lh: 1800 } },
    { name: 'Rak dengan dek papan', params: { deck: true, goods: false } },
  ],
  generate,
  envelope: (p) => { const W = (p.n * p.bw) / 2 + UP / 2; return { x: [-W, W], y: [0, p.lv * p.lh], z: [-p.d / 2, p.d / 2] }; },
  info: (p) => [{ label: 'Posisi palet', value: String(p.n * 2 * p.lv) }, { label: 'Tinggi total', value: `${p.lv * p.lh} mm` }],
};
