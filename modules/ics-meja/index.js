import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Dimensi', [
    sel('shape', 'Bentuk', 'rect', [['rect', 'Persegi panjang'], ['round', 'Bulat']]),
    num('w', 'Lebar / diameter', 1600, 600, 3200, 50), num('d', 'Kedalaman (persegi)', 800, 400, 1200, 50), num('h', 'Tinggi', 750, 400, 1100, 10)]),
  group('top', 'Top', [num('tt', 'Tebal top', 40, 18, 80, 2), num('oh', 'Jarak kaki dari tepi', 80, 20, 250, 10)]),
  group('leg', 'Kaki', [
    sel('legs', 'Gaya kaki', 'kaki4', [['kaki4', 'Empat kaki'], ['panel', 'Dua panel'], ['pedestal', 'Pedestal tengah']]),
    num('ls', 'Ukuran kaki', 60, 30, 120, 5), bool('apron', 'Rangka bawah top', true), num('ah', 'Tinggi rangka bawah', 80, 40, 150, 5), bool('shelf', 'Rak bawah', false)]),
] };

const depth = (p) => (p.shape === 'round' ? p.w : p.d);

export default {
  id: 'ics-meja', name: 'ICS-Meja', code: 'MJA', phase: 'F3', description: 'Meja makan, kerja, dan bulat: top, kaki, rangka.',
  icon: '<path d="M3 8h18M5 8v12M19 8v12M8 8v4M16 8v4"/>',
  schema,
  presets: [
    { name: 'Meja makan 160', params: {} },
    { name: 'Meja kerja', params: { w: 1400, d: 700, h: 740, legs: 'panel', apron: false } },
    { name: 'Meja bulat pedestal', params: { shape: 'round', w: 1100, legs: 'pedestal', h: 740 } },
    { name: 'Meja dengan rak', params: { shelf: true, w: 1200, d: 600, h: 650 } },
  ],
  generate(p) {
    const b = new Builder(), W = p.w, D = depth(p), yt = p.h - p.tt;
    if (p.shape === 'round') b.cyl('Top', 'Top', 'kayu', W, [yt, p.h]);
    else b.box('Top', 'Top', 'kayu', [-W / 2, W / 2], [yt, p.h], [-D / 2, D / 2]);
    const lx = W / 2 - p.oh, lz = D / 2 - p.oh;
    if (p.legs === 'pedestal') {
      const dia = Math.min(W, D) * 0.45;
      b.cyl('Kolom', 'Kaki', 'kayu', Math.max(p.ls, 80), [60, yt]);
      b.cyl('Alas pedestal', 'Kaki', 'kayu', dia, [0, 60]);
      return b.parts;
    }
    const s = p.ls;
    if (p.legs === 'panel') {
      for (const sx of [-1, 1]) b.box('Panel kaki', 'Kaki', 'kayu', sx < 0 ? [-lx, -lx + p.tt] : [lx - p.tt, lx], [0, yt], [-lz, lz]);
      b.box('Penghubung', 'Rangka', 'rangka', [-lx + p.tt, lx - p.tt], [yt - p.ah, yt], [-s / 2, s / 2]);
    } else {
      const pos = p.shape === 'round' ? [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => [a * W * 0.28, c * W * 0.28]) : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => [a * (lx - s / 2), c * (lz - s / 2)]);
      for (const [x, z] of pos) b.box('Kaki', 'Kaki', 'kayu', [x - s / 2, x + s / 2], [0, yt], [z - s / 2, z + s / 2]);
      if (p.apron && p.shape === 'rect') {
        const ix = lx - s, iz = lz - s;
        for (const sz of [-1, 1]) b.box('Rangka bawah', 'Rangka', 'rangka', [-ix, ix], [yt - p.ah, yt], sz < 0 ? [-lz, -lz + s * 0.5] : [lz - s * 0.5, lz]);
        for (const sx of [-1, 1]) b.box('Rangka bawah', 'Rangka', 'rangka', sx < 0 ? [-lx, -lx + s * 0.5] : [lx - s * 0.5, lx], [yt - p.ah, yt], [-iz, iz]);
      }
      if (p.shelf && p.shape === 'rect') b.box('Rak bawah', 'Rak', 'multipleks', [-lx + s, lx - s], [Math.min(200, yt / 3), Math.min(200, yt / 3) + 18], [-lz + s, lz - s]);
    }
    return b.parts;
  },
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [0, p.h], z: [-depth(p) / 2, depth(p) / 2] }),
};
