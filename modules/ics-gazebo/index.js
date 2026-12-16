import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const PS = 120, OV = 400, DEG = 180 / Math.PI;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 3000, 2000, 6000, 100), num('D', 'Kedalaman', 3000, 2000, 6000, 100), num('H', 'Tinggi tiang', 2400, 2200, 3000, 100)]),
  group('roof', 'Atap', [num('rh', 'Tinggi puncak atap', 900, 500, 1500, 50)]),
  group('opt', 'Opsi', [bool('floor', 'Lantai beton', true), bool('bench', 'Bangku keliling', true)]),
] };

function generate(p) {
  const b = new Builder(), { W, D, H, rh } = p, ft = p.floor ? 150 : 0, hw = W / 2, hd = D / 2;
  if (p.floor) b.box('Lantai gazebo', 'Lantai', 'beton', [-hw - 100, hw + 100], [0, ft], [-hd - 100, hd + 100]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('Tiang', 'Tiang', 'kayu', sx < 0 ? [-hw, -hw + PS] : [hw - PS, hw], [ft, H], sz < 0 ? [-hd, -hd + PS] : [hd - PS, hd]);
  for (const s of [-1, 1]) {
    b.box('Balok keliling x', 'Balok', 'kayu', [-hw + PS, hw - PS], [H - 150, H], s < 0 ? [-hd, -hd + 100] : [hd - 100, hd]);
    b.box('Balok keliling z', 'Balok', 'kayu', s < 0 ? [-hw, -hw + 100] : [hw - 100, hw], [H - 150, H], [-hd + PS, hd - PS]);
  }
  const rz = hd + OV, rx = hw + OV, az = Math.atan2(rh, rz) * DEG, ax = Math.atan2(rh, rx) * DEG;
  const lz = Math.hypot(rz, rh), lx = Math.hypot(rx, rh);
  for (const s of [-1, 1]) {
    b.rot('Penutup atap z', 'Atap', 'genteng', W + 2 * OV, 30, lz, [0, H + rh / 2, (s * rz) / 2], [s * az, 0, 0]);
    b.rot('Penutup atap x', 'Atap', 'genteng', lx, 30, D + 2 * OV, [(s * rx) / 2, H + rh / 2, 0], [0, 0, -s * ax]);
    for (const t of [-1, 1]) b.member('Rusuk hip', 'Atap', 'kayu', [s * rx, H, t * rz], [0, H + rh, 0], 60, 80);
  }
  b.cyl('Mahkota atap', 'Atap', 'kayu', 80, [H + rh, H + rh + 250]);
  if (p.bench) {
    const by = ft, bl = 400, zs = [-hd + PS + bl, hd - PS];
    b.box('Bangku belakang', 'Bangku', 'beton', [-hw + PS, hw - PS], [by, by + 400], [-hd + PS, -hd + PS + bl]);
    b.box('Dudukan belakang', 'Bangku', 'kayu', [-hw + PS, hw - PS], [by + 400, by + 430], [-hd + PS, -hd + PS + bl]);
    for (const s of [-1, 1]) {
      const xa = s < 0 ? -hw + PS : hw - PS - bl, xb = xa + bl;
      b.box('Bangku samping', 'Bangku', 'beton', [xa, xb], [by, by + 400], zs);
      b.box('Dudukan samping', 'Bangku', 'kayu', [xa, xb], [by + 400, by + 430], zs);
    }
  }
  return b.parts;
}

export default {
  id: 'ics-gazebo', layer: 'A-ROOF', name: 'ICS-Gazebo', code: 'GZB', phase: 'F10', description: 'Gazebo 4 tiang atap limas: balok keliling, rusuk hip, bangku, lantai.',
  icon: '<path d="M3 10l9-6 9 6M6 10v10M18 10v10M3 20h18"/>',
  schema,
  presets: [
    { name: 'Gazebo taman 3 x 3 m', params: {} },
    { name: 'Gazebo besar 5 x 4 m', params: { W: 5000, D: 4000, rh: 1200 } },
    { name: 'Gazebo kecil tanpa bangku', params: { W: 2200, D: 2200, bench: false } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Luas lantai', value: `${((p.W * p.D) / 1e6).toFixed(1)} m²` }],
};
