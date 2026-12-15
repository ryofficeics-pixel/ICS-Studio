import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const CS = 150, BW = 100, BH = 200, SHEET = [2440, 1220], G = 1.5;
const schema = { groups: [
  group('plan', 'Denah', [num('L', 'Panjang', 8000, 3000, 12000, 500), num('W', 'Lebar', 5000, 3000, 8000, 500), num('Hm', 'Tinggi lantai mezanin', 3000, 2400, 3500, 100), num('span', 'Bentang kolom maks.', 3000, 2000, 3500, 100)]),
  group('deck', 'Lantai', [sel('deck', 'Dek', 'multipleks', [['multipleks', 'Multipleks 18 mm'], ['bondek', 'Bondek + cor (60 mm)']]), num('js', 'Jarak balok anak', 800, 500, 1000, 100)]),
  group('rail', 'Railing', [bool('rail', 'Railing keliling', true), num('rh', 'Tinggi railing', 1000, 900, 1200, 50)]),
] };

const lin = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n);
function generate(p) {
  const b = new Builder(), { L, W, Hm } = p, X = L / 2, Z = W / 2, dt = p.deck === 'bondek' ? 60 : 18;
  const nx = Math.ceil(L / p.span), nz = Math.ceil(W / p.span), xs = lin(-X, X, nx), zs = lin(-Z, Z, nz), yb = Hm - dt;
  for (const x of xs) for (const z of zs) b.box('Kolom', 'Kolom', 'besi', [x - CS / 2, x + CS / 2], [0, yb - BH], [z - CS / 2, z + CS / 2]);
  for (const z of zs) for (let i = 0; i < nx; i++) b.box('Balok induk', 'Balok', 'besi', [xs[i] + CS / 2, xs[i + 1] - CS / 2], [yb - BH, yb], [z - BW / 2, z + BW / 2]);
  const nj = Math.max(1, Math.floor(L / p.js));
  for (let k = 0; k < nj; k++) { const x = -X + ((k + 0.5) * L) / nj; for (let j = 0; j < nz; j++) b.box('Balok anak', 'Balok', 'besi', [x - 30, x + 30], [yb - BH, yb], [zs[j] + BW / 2, zs[j + 1] - BW / 2]); }
  for (let x = -X; x < X - 0.5; x += SHEET[0]) for (let z = -Z; z < Z - 0.5; z += SHEET[1]) {
    const xa = x + G, xb = Math.min(x + SHEET[0], X) - G, za = z + G, zb = Math.min(z + SHEET[1], Z) - G;
    if (xb - xa > 3 && zb - za > 3) b.box(p.deck === 'bondek' ? 'Pelat bondek' : 'Papan multipleks', 'Dek', p.deck === 'bondek' ? 'beton' : 'multipleks', [xa, xb], [yb, Hm], [za, zb]);
  }
  if (p.rail) {
    const post = (x, z) => b.box('Tiang railing', 'Railing', 'besi', [x - 20, x + 20], [Hm, Hm + p.rh], [z - 20, z + 20]);
    const run = (pts, alongX, fixed) => pts.forEach((v, i) => {
      if (i + 1 >= pts.length) return;
      for (const y of [p.rh - 40, p.rh / 2]) b.box('Rel railing', 'Railing', 'besi', alongX ? [v + 20, pts[i + 1] - 20] : [fixed - 15, fixed + 15], [Hm + y, Hm + y + 30], alongX ? [fixed - 15, fixed + 15] : [v + 20, pts[i + 1] - 20]);
    });
    const px = lin(-X + 20, X - 20, Math.ceil(L / 1200)), pz = lin(-Z + 20, Z - 20, Math.ceil(W / 1200));
    for (const z of [-Z + 20, Z - 20]) { px.forEach((x) => post(x, z)); run(px, true, z); }
    for (const x of [-X + 20, X - 20]) { pz.slice(1, -1).forEach((z) => post(x, z)); run(pz, false, x); }
  }
  return b.parts;
}

export default {
  id: 'ics-mezanin', layer: 'S-STEEL', name: 'ICS-Mezanin', code: 'MZN', phase: 'F9', description: 'Mezanin baja: kolom, balok induk dan anak, dek multipleks atau bondek, railing.',
  icon: '<path d="M3 21V4M21 21V4M3 11h18M3 21h18M8 11v10M16 11v10"/>',
  schema,
  presets: [
    { name: 'Mezanin 8 x 5', params: {} },
    { name: 'Mezanin gudang bondek', params: { L: 12000, W: 8000, deck: 'bondek', Hm: 3500 } },
    { name: 'Mezanin kecil tanpa railing', params: { L: 4000, W: 3000, rail: false } },
  ],
  generate,
  envelope: (p) => ({ x: [-p.L / 2 - CS / 2, p.L / 2 + CS / 2], y: [0, p.Hm + (p.rail ? p.rh : 0)], z: [-p.W / 2 - CS / 2, p.W / 2 + CS / 2] }),
  info: (p) => [{ label: 'Luas lantai mezanin', value: `${((p.L * p.W) / 1e6).toFixed(1)} m²` }, { label: 'Jumlah kolom', value: String((Math.ceil(p.L / p.span) + 1) * (Math.ceil(p.W / p.span) + 1)) }],
};
