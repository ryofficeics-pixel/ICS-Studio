import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const LN = 20, STEP = 300, RISE = 250, WL = 150;
const schema = { groups: [
  group('pool', 'Kolam', [num('L', 'Panjang dalam', 6000, 3000, 12000, 500), num('W', 'Lebar dalam', 3000, 2000, 5000, 250), num('D', 'Kedalaman', 1200, 900, 1800, 100), num('t', 'Tebal dinding beton', 200, 150, 300, 10), num('ns', 'Jumlah anak tangga kolam', 2, 0, 3, 1)]),
  group('edge', 'Tepi dan dek', [num('cw', 'Lebar coping', 300, 200, 500, 50), num('dk', 'Lebar dek kayu', 1500, 0, 3000, 100), bool('water', 'Tampilkan air', true)]),
] };

function generate(p) {
  const b = new Builder(), { L, W, D, t, ns, cw, dk } = p, X = L / 2, Z = W / 2;
  b.box('Dasar beton', 'Struktur', 'beton', [-X - t, X + t], [-D - t, -D], [-Z - t, Z + t]);
  for (const s of [-1, 1]) {
    b.box('Dinding beton', 'Struktur', 'beton', [-X - t, X + t], [-D, 0], s < 0 ? [-Z - t, -Z] : [Z, Z + t]);
    b.box('Dinding ujung', 'Struktur', 'beton', s < 0 ? [-X - t, -X] : [X, X + t], [-D, 0], [-Z, Z]);
    b.box('Keramik dinding', 'Keramik', 'keramik', [-X, X], [-D + LN, 0], s < 0 ? [-Z, -Z + LN] : [Z - LN, Z]);
    b.box('Keramik dinding ujung', 'Keramik', 'keramik', s < 0 ? [-X, -X + LN] : [X - LN, X], [-D + LN, 0], [-Z + LN, Z - LN]);
  }
  b.box('Keramik dasar', 'Keramik', 'keramik', [-X, X], [-D, -D + LN], [-Z, Z]);
  const xi = X - LN, zi = Z - LN, wx = xi - ns * STEP; // interior; steps sit against the +x end
  for (let k = 1; k <= ns; k++) {
    const x1 = xi - (k - 1) * STEP, x0 = x1 - STEP;
    b.box(`Tangga kolam ${k}`, 'Tangga', 'beton', [x0, x1], [-D + LN, -k * RISE], [-zi, zi]);
    if (p.water) b.box('Air', 'Air', 'kaca', [x0, x1], [-k * RISE, -WL], [-zi, zi]);
  }
  if (p.water) b.box('Air', 'Air', 'kaca', [-xi, wx], [-D + LN, -WL], [-zi, zi]);
  const E = X + t + cw, C = Z + t + cw;
  for (const s of [-1, 1]) {
    b.box('Coping', 'Coping', 'batu', [-E, E], [0, 50], s < 0 ? [-C, -Z + 60] : [Z - 60, C]);
    b.box('Coping ujung', 'Coping', 'batu', s < 0 ? [-E, -X + 60] : [X - 60, E], [0, 50], [-Z + 60, Z - 60]);
    if (dk > 0) {
      b.box('Dek kayu', 'Dek', 'kayu', [-E - dk, E + dk], [0, 30], s < 0 ? [-C - dk, -C] : [C, C + dk]);
      b.box('Dek kayu ujung', 'Dek', 'kayu', s < 0 ? [-E - dk, -E] : [E, E + dk], [0, 30], [-C, C]);
    }
  }
  return b.parts;
}

export default {
  id: 'ics-kolam', layer: 'C-POOL', name: 'ICS-Kolam', code: 'KLM', phase: 'F9', description: 'Kolam renang kecil: struktur beton, lapis keramik, tangga, air, coping, dek kayu.',
  icon: '<path d="M3 17c3 2 6-2 9 0s6-2 9 0M3 12c3 2 6-2 9 0s6-2 9 0M7 4v8M13 4v8M7 6h6"/>',
  schema,
  presets: [
    { name: 'Kolam 6 x 3', params: {} },
    { name: 'Kolam anak dangkal', params: { L: 4000, W: 2500, D: 900, ns: 1 } },
    { name: 'Kolam panjang 10 x 4', params: { L: 10000, W: 4000, D: 1600, ns: 3, dk: 2500 } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Volume air', value: `${((p.L * p.W * (p.D - 150 - LN)) / 1e9).toFixed(1)} m³ (perkiraan, tanpa tangga)` }, { label: 'Luas permukaan', value: `${((p.L * p.W) / 1e6).toFixed(1)} m²` }],
};
