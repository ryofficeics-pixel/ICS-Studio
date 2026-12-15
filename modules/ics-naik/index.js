import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Tangga', [
    sel('type', 'Bentuk', 'lurus', [['lurus', 'Lurus'], ['L', 'Bentuk L dengan bordes']]),
    num('H', 'Tinggi lantai ke lantai', 3000, 2400, 4500, 50), num('w', 'Lebar tangga', 1000, 700, 1500, 50),
    num('rt', 'Tinggi anak tangga target', 175, 150, 200, 5), num('g', 'Lebar injakan', 270, 220, 320, 5)]),
  group('stp', 'Anak tangga', [num('tt', 'Tebal injakan', 40, 25, 50, 5), num('nos', 'Nosing', 20, 0, 40, 5), sel('turn', 'Belok (bentuk L)', 1, [[1, 'Kanan'], [-1, 'Kiri']])]),
  group('rail', 'Railing', [sel('rail', 'Sisi railing', 'both', [['none', 'Tanpa'], ['left', 'Kiri'], ['right', 'Kanan'], ['both', 'Dua sisi']]), num('rh', 'Tinggi railing', 900, 800, 1100, 50)]),
] };
const RT = 18, SLAB = 600, SW = 40, SECT = 200, BAL = 20;

function plan(p) {
  const n = Math.max(2, Math.round(p.H / p.rt)), r = p.H / n, L = p.type === 'L' && n >= 4;
  return { n, r, L, k: L ? Math.floor(n / 2) : n };
}

// One straight flight in local coords: width centred on x=0, riser 0 at z=0, climbing toward -z.
function flight(b, p, n, r, last) {
  const { w: W, g, tt, nos, rh } = p;
  for (let i = 0; i < n; i++) {
    b.box('Riser', 'Anak tangga', 'multipleks', [-W / 2, W / 2], [i * r, (i + 1) * r - tt], [-i * g - RT, -i * g]);
    if (i < n - 1) b.box('Injakan', 'Anak tangga', 'kayu', [-W / 2, W / 2], [(i + 1) * r - tt, (i + 1) * r], [-(i + 1) * g, -i * g + nos]);
  }
  for (const s of [-1, 1]) {
    b.member('Balok tangga', 'Rangka', 'kayu', [s * (W / 2 + SW / 2), 130, 0], [s * (W / 2 + SW / 2), 130 + (n - 1) * r, -(n - 1) * g], SW, SECT);
    if (p.rail === 'both' || p.rail === (s < 0 ? 'left' : 'right')) {
      for (let i = 0; i < n - 1; i++) b.box('Baluster', 'Railing', 'besi', [s * (W / 2 - 15) - BAL / 2, s * (W / 2 - 15) + BAL / 2], [(i + 1) * r, (i + 1) * r + rh], [-(i + 0.5) * g - BAL / 2, -(i + 0.5) * g + BAL / 2]);
      if (n > 2) b.member('Handrail', 'Railing', 'kayu', [s * (W / 2 - 15), r + rh + 25, -0.5 * g], [s * (W / 2 - 15), (n - 1) * r + rh + 25, -(n - 1.5) * g], 50, 50);
    }
  }
  if (last) b.box('Lantai atas', 'Lantai', 'lantai', [-W / 2, W / 2], [n * r - 150, n * r], [-(n - 1) * g - RT - SLAB, -(n - 1) * g - RT]);
}

export default {
  id: 'ics-naik', layer: 'A-STAIR', name: 'ICS-Naik', code: 'NAK', phase: 'F4', description: 'Tangga: riser/going, bordes, rumus kenyamanan, railing.',
  icon: '<path d="M3 20h5v-4h4v-4h4V8h5M3 20v1M21 8V4"/>',
  schema,
  presets: [
    { name: 'Tangga lurus 3 m', params: {} },
    { name: 'Tangga L bordes', params: { type: 'L', H: 3200, w: 1100 } },
    { name: 'Tangga landai', params: { rt: 160, g: 300, H: 2800 } },
    { name: 'Tangga tanpa railing', params: { rail: 'none', w: 900 } },
  ],
  generate(p) {
    const b = new Builder(), { n, r, L, k } = plan(p), W = p.w;
    if (!L) { flight(b, p, n, r, true); return b.parts; }
    const f1 = new Builder();
    flight(f1, p, k, r, false);
    const run = (k - 1) * p.g + RT;
    b.parts.push(...f1.parts);
    b.box('Bordes', 'Lantai', 'lantai', [-W / 2, W / 2], [k * r - 150, k * r], [-run - W, -run]);
    const f2 = new Builder();
    flight(f2, p, n - k, r, true);
    b.merge(f2.parts, 'Tangga 2', [p.turn * (W / 2), k * r, -run - W / 2], -p.turn * 90);
    return b.parts;
  },
  envelope(p) {
    const { n, r, L, k } = plan(p), W = p.w, top = Math.max(p.H, (n - 1) * r + p.rh + 80);
    const m = SW + 10;
    if (!L) return { x: [-W / 2 - m, W / 2 + m], y: [0, top], z: [-(n - 1) * p.g - RT - SLAB - 1, p.nos + 80] };
    const run = (k - 1) * p.g + RT, reach = W / 2 + RT + (n - k - 1) * p.g + RT + SLAB + m;
    return { x: p.turn > 0 ? [-W / 2 - m, reach] : [-reach, W / 2 + m], y: [0, top], z: [-run - W - m, p.nos + 80] };
  },
  info(p) {
    const { n, r, L, k } = plan(p), g = p.g, blondel = 2 * r + g, ang = (Math.atan(r / g) * 180) / Math.PI;
    return [
      { label: 'Jumlah tanjakan', value: `${n}${L ? ` (${k} + ${n - k}, bordes)` : ''}` },
      { label: 'Tinggi tanjakan', value: `${r.toFixed(1)} mm`, ok: r >= 150 && r <= 200 },
      { label: 'Lebar injakan', value: `${g} mm`, ok: g >= 220 && g <= 320 },
      { label: 'Rumus 2R + G (600–650)', value: `${blondel.toFixed(0)} mm`, ok: blondel >= 600 && blondel <= 650 },
      { label: 'Sudut kemiringan', value: `${ang.toFixed(1)}°`, ok: ang >= 25 && ang <= 40 },
    ];
  },
};
