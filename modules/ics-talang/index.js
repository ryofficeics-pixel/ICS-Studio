import { Builder } from '../../core/geometry/parts.js';
import { num, group } from '../../core/schema/params.js';

const T = 1.5;
const schema = { groups: [
  group('gut', 'Talang', [num('L', 'Panjang talang', 6000, 2000, 20000, 500), num('gw', 'Lebar talang', 150, 100, 250, 10), num('gd', 'Tinggi talang', 100, 70, 150, 10), num('H', 'Tinggi talang dari tanah', 3200, 2500, 8000, 100), num('bs', 'Jarak braket', 800, 500, 1200, 50)]),
  group('pipe', 'Pipa tegak', [num('np', 'Jumlah pipa tegak', 1, 1, 4, 1), num('pd', 'Diameter pipa', 75, 63, 110, 1)]),
] };

function generate(p) {
  const b = new Builder(), { L, gw, gd, H, bs } = p, X = L / 2;
  b.box('Fascia', 'Fascia', 'kayu', [-X, X], [H - 60, H + gd], [-18, 0]);
  b.box('Dasar talang', 'Talang', 'logam', [-X, X], [H, H + T], [0, gw]);
  for (const [z0, z1] of [[0, T], [gw - T, gw]]) b.box('Sisi talang', 'Talang', 'logam', [-X, X], [H + T, H + gd], [z0, z1]);
  for (const [x0, x1] of [[-X, -X + T], [X - T, X]]) b.box('Penutup ujung', 'Talang', 'logam', [x0, x1], [H + T, H + gd], [T, gw - T]);
  const nb = Math.floor(L / bs);
  for (let i = 0; i <= nb; i++) { const x = -X + 10 + ((L - 20) * i) / nb; b.box('Braket', 'Braket', 'hardware', [x - 10, x + 10], [H - 60, H], [0, gw]); }
  for (let k = 0; k < p.np; k++) b.cyl('Pipa tegak', 'Pipa', 'logam', p.pd, [0, H], -X + (L * (k + 0.5)) / p.np, gw / 2);
  return b.parts;
}

export default {
  id: 'ics-talang', layer: 'A-ROOF', name: 'ICS-Talang', code: 'TLG', phase: 'F7', description: 'Talang air hujan: fascia, talang, braket, dan pipa tegak.',
  icon: '<path d="M3 6h18v4H3zM6 10v12M3 22h6"/>',
  schema,
  presets: [
    { name: 'Talang rumah 6 m', params: {} },
    { name: 'Talang gudang 18 m, 3 pipa', params: { L: 18000, np: 3, gw: 200, gd: 130, H: 5500, pd: 90 } },
  ],
  generate,
  envelope: (p) => ({ x: [-p.L / 2, p.L / 2], y: [0, p.H + p.gd], z: [-18, p.gw] }),
  info: (p) => [{ label: 'Luas daerah layan perkiraan (per pipa)', value: `${(p.L / p.np / 1000 * 5).toFixed(0)} m² (asumsi lebar atap 5 m)` }],
};
