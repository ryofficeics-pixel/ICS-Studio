import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const T = 9, SHEET = [2400, 1200], G = 1.5;
const schema = { groups: [
  group('room', 'Ruang', [num('w', 'Lebar ruang', 4000, 2000, 8000, 100), num('l', 'Panjang ruang', 3500, 2000, 8000, 100), num('ch', 'Tinggi plafon dari lantai', 2800, 2400, 4000, 50)]),
  group('type', 'Model', [
    sel('type', 'Model plafon', 'datar', [['datar', 'Datar'], ['tray', 'Drop ceiling (tray)']]),
    num('dw', 'Lebar bingkai drop', 450, 300, 800, 50), num('dd', 'Tinggi naik bagian tengah', 150, 80, 300, 10), bool('led', 'Lampu LED strip di tepi', true)]),
  group('frame', 'Rangka', [num('pitch', 'Jarak rangka bagi', 600, 400, 600, 100)]),
] };

function tiles(b, y0, y1, [x0, x1], [z0, z1]) {
  for (let x = x0; x < x1 - 0.5; x += SHEET[0]) for (let z = z0; z < z1 - 0.5; z += SHEET[1]) {
    const xa = x + G, xb = Math.min(x + SHEET[0], x1) - G, za = z + G, zb = Math.min(z + SHEET[1], z1) - G;
    if (xb - xa > 3 && zb - za > 3) b.box('Papan gypsum', 'Papan', 'gypsum', [xa, xb], [y0, y1], [za, zb]);
  }
}
const lin = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n);
const topY = (p) => p.ch + (p.type === 'tray' ? p.dd : 0);

function generate(p) {
  const b = new Builder(), { w, l, ch, dw, dd } = p, W = w / 2, L = l / 2;
  if (p.type === 'tray') {
    const a = L - dw, c = W - dw;
    tiles(b, ch - T, ch, [-W, W], [-L, -a]); tiles(b, ch - T, ch, [-W, W], [a, L]);
    tiles(b, ch - T, ch, [-W, -c], [-a, a]); tiles(b, ch - T, ch, [c, W], [-a, a]);
    for (const z of [-a, a - T]) b.box('Dinding drop', 'Drop', 'gypsum', [-c, c], [ch, ch + dd], [z, z + T]);
    for (const x of [-c, c - T]) b.box('Dinding drop', 'Drop', 'gypsum', [x, x + T], [ch, ch + dd], [-a + T, a - T]);
    tiles(b, ch + dd - T, ch + dd, [-c + T, c - T], [-a + T, a - T]);
    if (p.led) {
      for (const z of [-a - 15, a]) b.box('LED strip', 'LED', 'lampu', [-c + T, c - T], [ch, ch + 10], [z, z + 15]);
      for (const x of [-c - 15, c]) b.box('LED strip', 'LED', 'lampu', [x, x + 15], [ch, ch + 10], [-a + T, a - T]);
    }
  } else tiles(b, ch - T, ch, [-W, W], [-L, L]);
  const yt = topY(p), nz = Math.ceil(l / 1200), nx = Math.ceil(w / p.pitch);
  for (const x of lin(-W + 20, W - 20, nx)) b.box('Rangka bagi', 'Rangka', 'besi', [x - 20, x + 20], [yt, yt + 40], [-L + 20, L - 20]);
  for (const z of lin(-L + 20, L - 20, nz)) b.box('Rangka utama', 'Rangka', 'besi', [-W + 20, W - 20], [yt + 40, yt + 80], [z - 20, z + 20]);
  return b.parts;
}

export default {
  id: 'ics-plafon', layer: 'A-CEIL', name: 'ICS-Plafon', code: 'PLF', phase: 'F7', description: 'Plafon gypsum datar atau drop ceiling dengan rangka hollow dan LED.',
  icon: '<path d="M3 5h18M3 5v4h18V5M6 9v3M12 9v3M18 9v3M4 15h16M4 19h16"/>',
  schema,
  presets: [
    { name: 'Kamar 4 x 3,5 datar', params: {} },
    { name: 'Ruang tamu drop + LED', params: { w: 5000, l: 4500, type: 'tray', ch: 3000 } },
    { name: 'Koridor 6 x 2', params: { w: 6000, l: 2000, ch: 2600 } },
  ],
  generate,
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [p.ch - T, topY(p) + 80], z: [-p.l / 2, p.l / 2] }),
  info: (p) => [{ label: 'Luas plafon', value: `${((p.w * p.l) / 1e6).toFixed(1)} m²` }, { label: 'Lembar gypsum (2,4 x 1,2 m)', value: String(generate(p).filter((q) => q.material === 'gypsum').length) }],
};
