import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('lot', 'Lahan', [num('n', 'Slot per baris', 6, 1, 12, 1), sel('rows', 'Baris', '2', [['1', 'Satu baris'], ['2', 'Dua baris berhadapan']]), num('aisle', 'Lebar jalur', 6000, 5000, 7500, 100)]),
  group('stall', 'Slot', [num('sw', 'Lebar slot', 2500, 2300, 3000, 50), num('sl', 'Panjang slot', 5000, 4500, 6000, 100)]),
  group('car', 'Mobil acuan skala', [num('cars', 'Jumlah mobil ditampilkan', 3, 0, 24, 1)]),
] };

function generate(p) {
  const b = new Builder(), rows = +p.rows, { n, sw, sl, aisle } = p, W = (n * sw) / 2, depth = rows * sl + aisle, z0 = -depth / 2;
  b.box('Perkerasan beton', 'Perkerasan', 'beton', [-W - 500, W + 500], [-100, 0], [z0 - 500, z0 + depth + 500]);
  const rowZ = rows === 2 ? [[z0, z0 + sl, 1], [z0 + depth - sl, z0 + depth, -1]] : [[z0 + depth - sl, z0 + depth, -1]];
  let cars = p.cars;
  for (const [za, zb, dir] of rowZ) {
    for (let i = 0; i <= n; i++) b.box('Marka slot', 'Marka', 'hpl', [-W + i * sw - 50, -W + i * sw + 50], [0, 10], [za, zb]);
    for (let i = 0; i < n; i++) {
      const cx = -W + (i + 0.5) * sw, zBack = dir > 0 ? za : zb;
      b.box('Stopper roda', 'Stopper', 'beton', [cx - 600, cx + 600], [0, 100], dir > 0 ? [zBack + 100, zBack + 250] : [zBack - 250, zBack - 100]);
      if (cars > 0) {
        cars--;
        const zc = dir > 0 ? za + 350 : zb - 350 - 4300; // car 4300 long, nose towards the aisle
        b.box('Mobil badan', 'Mobil', 'default', [cx - 900, cx + 900], [150, 850], [zc, zc + 4300]);
        b.box('Mobil kabin', 'Mobil', 'kaca', [cx - 800, cx + 800], [850, 1450], [zc + 900, zc + 3200]);
      }
    }
  }
  return b.parts;
}

export default {
  id: 'ics-parkir', layer: 'C-PARK', name: 'ICS-Parkir', code: 'PRK', phase: 'F7', description: 'Tata parkir mobil: slot, jalur, marka, stopper roda, mobil acuan skala.',
  icon: '<path d="M3 4h18v16H3zM8 4v8M13 4v8M18 4v8M3 16h18"/>',
  schema,
  presets: [
    { name: 'Parkir 2 baris x 6', params: {} },
    { name: 'Parkir satu baris x 4', params: { rows: '1', n: 4, aisle: 5500 } },
    { name: 'Parkir kantor 2 x 10', params: { n: 10, cars: 14 } },
  ],
  generate,
  envelope(p) { const rows = +p.rows, W = (p.n * p.sw) / 2 + 500, d = (rows * p.sl + p.aisle) / 2 + 500; return { x: [-W, W], y: [-100, 1450], z: [-d, d] }; },
  info: (p) => [{ label: 'Jumlah slot', value: String(p.n * +p.rows) }, { label: 'Luas perkerasan', value: `${(((p.n * p.sw + 1000) * (+p.rows * p.sl + p.aisle + 1000)) / 1e6).toFixed(0)} m²` }],
};
