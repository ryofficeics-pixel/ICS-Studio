import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Dimensi', [num('seats', 'Jumlah dudukan', 3, 1, 4, 1, ''), num('sw', 'Lebar tiap dudukan', 650, 400, 900, 10), num('d', 'Kedalaman', 900, 420, 1100, 10), num('sh', 'Tinggi dudukan', 430, 350, 500, 10), num('backH', 'Tinggi sandaran (dari lantai)', 850, 600, 1100, 10)]),
  group('arm', 'Lengan', [num('aw', 'Lebar lengan (0 = tanpa)', 150, 0, 250, 10), num('armH', 'Tinggi lengan', 600, 450, 700, 10)]),
  group('fr', 'Rangka', [num('legH', 'Tinggi kaki', 150, 60, 350, 10), num('lean', 'Kemiringan sandaran', 10, 0, 25, 1, '°'), bool('cushion', 'Bantal sandaran', true)]),
] };
const BT = 80, BASE = 120, CT = 140;

// Effective seat/back heights are raised when legs + base would leave no room for the cushion.
function dims(p) {
  const aw = p.aw, Wt = p.seats * p.sw + 2 * aw, yb = p.legH, ybTop = yb + BASE;
  const sh = Math.max(p.sh, ybTop + 60), backH = Math.max(p.backH, sh + 200), armH = Math.max(p.armH, sh + 50);
  return { aw, Wt, yb, ybTop, sh, backH, armH };
}

export default {
  id: 'ics-duduk', name: 'ICS-Duduk', code: 'DDK', phase: 'F3', description: 'Kursi dan sofa: dudukan, sandaran, lengan, kaki.',
  icon: '<path d="M5 11V8a3 3 0 013-3h8a3 3 0 013 3v3M3 12a2 2 0 014 0v3h10v-3a2 2 0 014 0v5H3zM6 17v3M18 17v3"/>',
  schema,
  presets: [
    { name: 'Sofa 3 dudukan', params: {} },
    { name: 'Kursi makan', params: { seats: 1, sw: 450, d: 480, sh: 450, backH: 900, aw: 0, legH: 400, cushion: false } },
    { name: 'Loveseat', params: { seats: 2, sw: 600, d: 850 } },
    { name: 'Armchair', params: { seats: 1, sw: 700, d: 900, aw: 160, backH: 900 } },
  ],
  generate(p) {
    const b = new Builder(), { aw, Wt, yb, ybTop, sh, backH, armH } = dims(p), D = p.d, X0 = -Wt / 2;
    const lg = Math.min(60, p.sw / 4);
    if (p.legH > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('Kaki', 'Rangka', 'kayu', sx < 0 ? [X0, X0 + lg] : [-X0 - lg, -X0], [0, yb], sz < 0 ? [-D / 2, -D / 2 + lg] : [D / 2 - lg, D / 2]);
    b.box('Rangka dudukan', 'Rangka', 'multipleks', [X0 + aw, -X0 - aw], [yb, ybTop], [-D / 2, D / 2]);
    if (aw > 0) for (const sx of [-1, 1]) b.box('Lengan', 'Rangka', 'multipleks', sx < 0 ? [X0, X0 + aw] : [-X0 - aw, -X0], [yb, armH], [-D / 2, D / 2]);
    b.box('Sandaran', 'Rangka', 'multipleks', [X0 + aw, -X0 - aw], [ybTop, backH], [-D / 2, -D / 2 + BT]);
    const zf = -D / 2 + BT, a = (p.lean * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
    for (let i = 0; i < p.seats; i++) {
      const xa = X0 + aw + i * p.sw;
      b.box('Dudukan', 'Dudukan', 'busa', [xa, xa + p.sw], [ybTop, sh], [zf, D / 2]);
      if (p.cushion) {
        const hc = (backH - 10 - sh - CT * sn) / cs;
        b.rot('Bantal sandaran', 'Dudukan', 'busa', p.sw - 20, hc, CT, [xa + p.sw / 2, sh + (hc / 2) * cs + (CT / 2) * sn, zf + (CT / 2) * cs + (hc / 2) * sn], [-p.lean, 0, 0]);
      }
    }
    return b.parts;
  },
  envelope(p) {
    const { Wt } = dims(p);
    return { x: [-Wt / 2, Wt / 2], y: [0, Math.max(dims(p).backH, dims(p).armH)], z: [-p.d / 2, p.d / 2] };
  },
};
