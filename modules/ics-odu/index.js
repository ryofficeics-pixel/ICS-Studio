import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const schema = { groups: [
  group('unit', 'Unit luar AC', [num('w', 'Lebar', 800, 600, 1100, 10), num('h', 'Tinggi', 550, 450, 800, 10), num('d', 'Kedalaman', 300, 250, 450, 10), num('n', 'Jumlah unit (berdampingan)', 1, 1, 3, 1)]),
  group('mount', 'Dudukan', [sel('mount', 'Pemasangan', 'braket', [['braket', 'Braket dinding'], ['lantai', 'Lantai / pondasi beton']]), num('yb', 'Tinggi braket dari lantai', 2200, 1000, 4000, 100), bool('wall', 'Tampilkan dinding acuan', true), bool('roof', 'Pelindung hujan di atas unit', true)]),
] };

function generate(p) {
  const b = new Builder(), { w, h, d, n } = p, gap = 150, total = n * w + (n - 1) * gap, T = total / 2, yb = p.mount === 'lantai' ? 100 : p.yb;
  const zf = 60; // unit stands 60 mm off the wall
  if (p.wall) b.box('Dinding acuan', 'Dinding', 'dinding', [-T - 400, T + 400], [0, Math.max(yb + h + 600, 2800)], [-150, 0]);
  if (p.mount === 'lantai') b.box('Pondasi unit', 'Dudukan', 'beton', [-T - 100, T + 100], [0, 100], [zf - 50, zf + d + 50]);
  for (let i = 0; i < n; i++) {
    const cx = -T + w / 2 + i * (w + gap), x0 = cx - w / 2, x1 = cx + w / 2;
    b.box('Unit luar', 'Unit', 'logam', [x0, x1], [yb, yb + h], [zf, zf + d - 8]);
    b.box('Grill depan', 'Unit', 'hardware', [x0 + 30, x1 - 30], [yb + 30, yb + h - 30], [zf + d - 8, zf + d]);
    if (p.mount === 'braket') for (const x of [cx - w / 2 + 90, cx + w / 2 - 90]) {
      b.box('Lengan braket', 'Dudukan', 'besi', [x - 20, x + 20], [yb - 40, yb], [0, zf + d]);
      b.member('Penopang braket', 'Dudukan', 'besi', [x, yb - 40, zf + d - 40], [x, yb - 40 - 350, 0], 40, 40);
    }
  }
  if (p.roof) b.box('Pelindung hujan', 'Pelindung', 'logam', [-T - 60, T + 60], [yb + h + 40, yb + h + 43], [0, zf + d + 120]);
  return b.parts;
}

export default {
  id: 'ics-odu', layer: 'M-HVAC', name: 'ICS-Odu', code: 'ODU', phase: 'F8', description: 'Unit luar AC: braket dinding atau pondasi lantai, pelindung hujan, hingga 3 unit.',
  icon: '<path d="M4 6h16v8H4zM12 10m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M6 14v4M18 14v4M4 18h16"/>',
  schema,
  presets: [
    { name: 'AC 1 PK di braket', params: {} },
    { name: 'AC di lantai atap/halaman', params: { mount: 'lantai', n: 2 } },
    { name: 'Tiga unit multi-split', params: { n: 3, w: 900, h: 650, d: 340 } },
  ],
  generate,
  envelope: envOf(generate),
};
