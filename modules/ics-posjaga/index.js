import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const T = 100, FL = 150, DH = 2000, SILL = 1000, WTOP = 1900, OV = 300;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 1500, 1200, 3000, 100), num('D', 'Kedalaman', 1500, 1200, 3000, 100), num('H', 'Tinggi dinding', 2600, 2400, 3200, 100)]),
  group('opt', 'Bukaan', [num('dw', 'Lebar pintu', 800, 700, 1000, 50), bool('win', 'Jendela samping dan belakang', true), num('open', 'Sudut buka pintu', 0, 0, 110, 5, '°')]),
] };

function wall(b, alongX, c, lo, hi, yb, yt, hole) {
  const bx = (a0, a1, y0, y1) => {
    if (a1 - a0 < 1 || y1 - y0 < 1) return;
    if (alongX) b.box('Dinding', 'Dinding', 'dinding', [a0, a1], [y0, y1], [c - T / 2, c + T / 2]);
    else b.box('Dinding', 'Dinding', 'dinding', [c - T / 2, c + T / 2], [y0, y1], [a0, a1]);
  };
  if (!hole) return bx(lo, hi, yb, yt);
  bx(lo, hole.a0, yb, yt); bx(hole.a1, hi, yb, yt); bx(hole.a0, hole.a1, yb, hole.y0); bx(hole.a0, hole.a1, hole.y1, yt);
}
function pane(b, alongX, c, a0, a1) {
  if (alongX) b.box('Kaca jendela', 'Bukaan', 'kaca', [a0, a1], [SILL, WTOP], [c - 4, c + 4]);
  else b.box('Kaca jendela', 'Bukaan', 'kaca', [c - 4, c + 4], [SILL, WTOP], [a0, a1]);
}

function generate(p) {
  const b = new Builder(), { W, D, H, dw } = p, hw = W / 2, hd = D / 2, yt = H, win = p.win;
  b.box('Lantai pos', 'Lantai', 'beton', [-hw - 100, hw + 100], [0, FL], [-hd - 100, hd + 100]);
  wall(b, true, hd - T / 2, -hw, hw, FL, yt, { a0: -dw / 2, a1: dw / 2, y0: FL, y1: FL + DH });
  b.hinged('Daun pintu', 'Bukaan', 'kayu', [-dw / 2, dw / 2], [FL, FL + DH], [hd - T / 2 - 20, hd - T / 2 + 20], -dw / 2 + 20, hd - T / 2, -p.open);
  const wz = Math.min(1000, D - 2 * T - 400), wx = Math.min(1000, W - 2 * T - 400);
  wall(b, true, -hd + T / 2, -hw, hw, FL, yt, win ? { a0: -wx / 2, a1: wx / 2, y0: SILL, y1: WTOP } : null);
  if (win) pane(b, true, -hd + T / 2, -wx / 2, wx / 2);
  for (const s of [-1, 1]) {
    wall(b, false, s * (hw - T / 2), -hd + T, hd - T, FL, yt, win ? { a0: -wz / 2, a1: wz / 2, y0: SILL, y1: WTOP } : null);
    if (win) pane(b, false, s * (hw - T / 2), -wz / 2, wz / 2);
  }
  b.box('Plat atap', 'Atap', 'beton', [-hw - OV, hw + OV], [yt, yt + 120], [-hd - OV, hd + OV]);
  return b.parts;
}

export default {
  id: 'ics-posjaga', layer: 'A-WALL', name: 'ICS-PosJaga', code: 'PJG', phase: 'F10', description: 'Pos jaga satpam: lantai, dinding berbukaan, pintu, jendela kaca, plat atap menjorok.',
  icon: '<path d="M4 21V9l8-5 8 5v12M10 21v-6h4v6M4 21h16"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Pos jaga 1,5 x 1,5 m', params: {} },
    { name: 'Pos jaga 2 x 2,5 m', params: { W: 2000, D: 2500, dw: 900 } },
    { name: 'Pos jaga tanpa jendela', params: { win: false } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Luas dalam', value: `${(((p.W - 2 * T) * (p.D - 2 * T)) / 1e6).toFixed(2)} m²` }],
};
