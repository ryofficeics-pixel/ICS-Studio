import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Dimensi', [num('w', 'Lebar', 1800, 600, 4000, 50), num('h', 'Tinggi', 2400, 1500, 3200, 50), num('t', 'Kedalaman', 60, 40, 120, 5)]),
  group('slat', 'Bilah', [
    sel('type', 'Pola', 'tegak', [['tegak', 'Bilah tegak'], ['datar', 'Bilah horizontal'], ['kisi', 'Kisi silang']]),
    num('sw', 'Lebar bilah', 25, 15, 60, 1), num('gap', 'Celah', 30, 15, 100, 5), num('fw', 'Lebar rangka', 50, 30, 80, 5)]),
] };

function generate(p) {
  const b = new Builder(), { w, h, t, fw } = p, W = w / 2, zs = t / 2, iw = w - 2 * fw, ih = h - 2 * fw;
  for (const sx of [-1, 1]) b.box('Tiang rangka', 'Rangka', 'kayu', sx < 0 ? [-W, -W + fw] : [W - fw, W], [0, h], [-t / 2, t / 2]);
  b.box('Rangka bawah', 'Rangka', 'kayu', [-W + fw, W - fw], [0, fw], [-t / 2, t / 2]);
  b.box('Rangka atas', 'Rangka', 'kayu', [-W + fw, W - fw], [h - fw, h], [-t / 2, t / 2]);
  const vert = (z0) => { const n = Math.max(1, Math.floor(iw / (p.sw + p.gap))); for (let k = 0; k < n; k++) { const x = -W + fw + (iw * (k + 0.5)) / n; b.box('Bilah tegak', 'Bilah', 'kayu', [x - p.sw / 2, x + p.sw / 2], [fw, h - fw], [z0, z0 + zs]); } };
  const hor = (z0) => { const n = Math.max(1, Math.floor(ih / (p.sw + p.gap))); for (let k = 0; k < n; k++) { const y = fw + (ih * (k + 0.5)) / n; b.box('Bilah datar', 'Bilah', 'kayu', [-W + fw, W - fw], [y - p.sw / 2, y + p.sw / 2], [z0, z0 + zs]); } };
  if (p.type === 'tegak') vert(-zs / 2); else if (p.type === 'datar') hor(-zs / 2);
  else { vert(0); hor(-zs); }
  return b.parts;
}

export default {
  id: 'ics-partisi', layer: 'A-PART', name: 'ICS-Partisi', code: 'PRT', phase: 'F7', description: 'Partisi bilah kayu atau kisi: rangka, bilah tegak/horizontal, celah.',
  icon: '<path d="M4 3h16v18H4zM8 3v18M12 3v18M16 3v18"/>',
  schema,
  presets: [
    { name: 'Partisi bilah tegak', params: {} },
    { name: 'Partisi horizontal', params: { type: 'datar', w: 1200, h: 2200 } },
    { name: 'Kisi silang', params: { type: 'kisi', sw: 20, gap: 60, t: 80 } },
  ],
  generate,
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [0, p.h], z: [-p.t / 2, p.t / 2] }),
};
