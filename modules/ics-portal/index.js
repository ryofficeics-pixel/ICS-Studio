import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('grid', 'As (grid)', [num('nx', 'Jumlah bentang arah x', 3, 1, 6, 1), num('nz', 'Jumlah bentang arah z', 2, 1, 4, 1), num('sx', 'Jarak as x', 5000, 3000, 8000, 100), num('sz', 'Jarak as z', 5000, 3000, 8000, 100)]),
  group('lvl', 'Lantai', [num('fl', 'Jumlah lantai', 2, 1, 3, 1), num('fh', 'Tinggi antar lantai', 3500, 3000, 4500, 100), bool('slab', 'Tampilkan plat lantai', true), num('ts', 'Tebal plat', 120, 100, 200, 10)]),
  group('mem', 'Penampang', [num('cs', 'Kolom (persegi)', 400, 250, 600, 25), num('bw', 'Lebar balok', 250, 200, 400, 25), num('bh', 'Tinggi balok', 400, 300, 700, 25)]),
] };

function generate(p) {
  const b = new Builder(), { nx, nz, sx, sz, fl, fh, cs, bh, ts } = p, bw = Math.min(p.bw, cs); // beams never wider than the column
  const xs = Array.from({ length: nx + 1 }, (_, i) => (i - nx / 2) * sx), zs = Array.from({ length: nz + 1 }, (_, j) => (j - nz / 2) * sz), C = cs / 2;
  for (let f = 1; f <= fl; f++) {
    const y0 = (f - 1) * fh, yf = f * fh;
    for (const x of xs) for (const z of zs) b.box(`Kolom lt.${f}`, 'Kolom', 'beton', [x - C, x + C], [y0, yf - ts], [z - C, z + C]);
    for (const z of zs) for (let i = 0; i < nx; i++) b.box(`Balok x lt.${f}`, 'Balok', 'beton', [xs[i] + C, xs[i + 1] - C], [yf - bh, yf - ts], [z - bw / 2, z + bw / 2]);
    for (const x of xs) for (let j = 0; j < nz; j++) b.box(`Balok z lt.${f}`, 'Balok', 'beton', [x - bw / 2, x + bw / 2], [yf - bh, yf - ts], [zs[j] + C, zs[j + 1] - C]);
    if (p.slab) b.box(`Plat lt.${f}`, 'Plat', 'beton', [xs[0] - C, xs[nx] + C], [yf - ts, yf], [zs[0] - C, zs[nz] + C]);
  }
  return b.parts;
}

export default {
  id: 'ics-portal', layer: 'S-COL', name: 'ICS-Portal', code: 'PTL', phase: 'F7', description: 'Portal beton: grid kolom, balok, dan plat per lantai; volume beton.',
  icon: '<path d="M4 21V3M20 21V3M4 8h16M4 15h16M12 21V3"/>',
  schema,
  presets: [
    { name: 'Gudang 2 lantai 3 x 2 bentang', params: {} },
    { name: 'Ruko 3 lantai', params: { nx: 2, nz: 3, sx: 4000, sz: 4500, fl: 3, fh: 3200 } },
    { name: 'Satu lantai tanpa plat', params: { fl: 1, slab: false, nx: 4, nz: 1 } },
  ],
  generate,
  envelope: (p) => ({ x: [-(p.nx * p.sx) / 2 - p.cs / 2, (p.nx * p.sx) / 2 + p.cs / 2], y: [0, p.fl * p.fh], z: [-(p.nz * p.sz) / 2 - p.cs / 2, (p.nz * p.sz) / 2 + p.cs / 2] }),
  info(p) {
    const parts = generate(p), v = (g) => parts.filter((q) => q.group === g).reduce((s, q) => s + (q.w * q.h * q.d) / 1e9, 0);
    return [{ label: 'Kolom / balok / plat', value: `${v('Kolom').toFixed(1)} / ${v('Balok').toFixed(1)} / ${v('Plat').toFixed(1)} m³` }, { label: 'Jumlah kolom', value: String(parts.filter((q) => q.group === 'Kolom').length) }];
  },
};
