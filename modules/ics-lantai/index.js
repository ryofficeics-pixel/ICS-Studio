import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('room', 'Ruang', [num('w', 'Lebar', 4000, 1500, 7000, 100), num('l', 'Panjang', 3000, 1500, 7000, 100)]),
  group('tile', 'Ubin', [
    num('tw', 'Panjang ubin', 600, 250, 1200, 50), num('tl', 'Lebar ubin', 600, 250, 1200, 50), num('th', 'Tebal ubin', 10, 8, 20, 1), num('g', 'Lebar nat', 3, 2, 10, 1),
    sel('pattern', 'Pola', 'lurus', [['lurus', 'Lurus'], ['bata', 'Susun bata (geser setengah)']])]),
] };

function generate(p) {
  const b = new Builder(), { w, l, tw, tl, th, g } = p;
  for (let r = 0, z0 = -l / 2; z0 < l / 2 - 1; r++, z0 += tl + g) {
    const z1 = Math.min(z0 + tl, l / 2), start = -w / 2 - (p.pattern === 'bata' && r % 2 ? (tw + g) / 2 : 0);
    for (let x = start; x < w / 2 - 1; x += tw + g) {
      const xa = Math.max(x, -w / 2), xb = Math.min(x + tw, w / 2);
      if (xb - xa <= 1) continue;
      const cut = xb - xa < tw - 0.5 || z1 - z0 < tl - 0.5;
      b.box(cut ? 'Ubin potong' : 'Ubin utuh', cut ? 'Potong' : 'Utuh', 'keramik', [xa, xb], [0, th], [z0, z1]);
    }
  }
  return b.parts;
}

export default {
  id: 'ics-lantai', layer: 'A-FLOOR', name: 'ICS-Lantai', code: 'LTI', phase: 'F7', description: 'Tata ubin lantai: pola, nat, ubin utuh dan potong, kebutuhan dus.',
  icon: '<path d="M3 3h18v18H3zM3 12h18M12 3v18M7.5 12v9M16.5 3v9"/>',
  schema,
  presets: [
    { name: 'Keramik 60 x 60', params: {} },
    { name: 'Granit 80 x 80', params: { tw: 800, tl: 800, w: 4800, l: 3200 } },
    { name: 'Plank 20 x 120 susun bata', params: { tw: 1200, tl: 200, th: 8, pattern: 'bata', g: 2 } },
  ],
  generate,
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [0, p.th], z: [-p.l / 2, p.l / 2] }),
  info(p) {
    const parts = generate(p), cut = parts.filter((q) => q.group === 'Potong').length, area = (p.w * p.l) / 1e6;
    return [{ label: 'Luas lantai', value: `${area.toFixed(2)} m²` }, { label: 'Ubin utuh / potong', value: `${parts.length - cut} / ${cut}` },
      { label: 'Kebutuhan +10% (lembar)', value: String(Math.ceil(parts.length * 1.1)) }];
  },
};
