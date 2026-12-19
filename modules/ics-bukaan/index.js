import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Bukaan', [
    sel('type', 'Jenis', 'pintu', [['pintu', 'Pintu'], ['jendela', 'Jendela']]),
    num('w', 'Lebar bukaan bersih', 900, 500, 2400, 10), num('h', 'Tinggi bukaan bersih', 2100, 500, 2800, 10),
    num('sill', 'Tinggi ambang jendela', 900, 300, 1500, 50), bool('threshold', 'Ambang pintu', false)]),
  group('frame', 'Kusen', [
    sel('mat', 'Bahan', 'kayu', [['kayu', 'Kayu'], ['alu', 'Aluminium']]),
    num('fw', 'Lebar profil kusen', 70, 40, 120, 5), num('fd', 'Tebal dinding / kedalaman kusen', 120, 80, 300, 10)]),
  group('leaf', 'Daun', [
    sel('leaves', 'Daun', 'single', [['single', 'Tunggal'], ['double', 'Ganda']]),
    sel('infill', 'Isian', 'solid', [['solid', 'Panel solid'], ['kaca', 'Kaca penuh'], ['kacaAtas', 'Kaca atas, solid bawah']]),
    num('lt', 'Tebal daun', 40, 30, 60, 5), num('sw', 'Lebar stile / rel', 80, 50, 140, 5),
    num('mx', 'Sekat vertikal kaca', 0, 0, 3, 1, ''), num('my', 'Sekat horizontal kaca', 0, 0, 3, 1, '')]),
  group('swing', 'Ayun', [
    sel('hinge', 'Engsel (daun tunggal)', 'left', [['left', 'Kiri'], ['right', 'Kanan']]),
    sel('dir', 'Arah buka', 'out', [['out', 'Keluar (+z)'], ['in', 'Ke dalam (-z)']]),
    num('angle', 'Sudut buka', 0, 0, 100, 5, '°')]),
  group('wall', 'Dinding sekitar', [bool('wall', 'Tampilkan dinding', true), num('wm', 'Lebar dinding sekitar', 300, 100, 800, 50)], false),
] };

const GAP = 3, HP = 4, HAND = 40;
const mk = (p) => (p.mat === 'alu' ? 'kusen-alu' : 'kusen-kayu');

function geo(p) {
  const door = p.type === 'pintu';
  const y0 = door ? (p.threshold ? 15 : 0) : p.sill + p.fw;
  const nLeaf = p.leaves === 'double' ? 2 : 1;
  const lw = nLeaf === 2 ? (p.w - 3 * GAP) / 2 : p.w - 2 * GAP;
  const lbot = y0 + (door && !p.threshold ? 10 : GAP), ltop = y0 + p.h - GAP;
  return { door, y0, nLeaf, lw, lbot, lh: ltop - lbot };
}

// Leaf in local coords: hinge axis at x=0, leaf extends to +sgn*lw. Centred on z=0.
function leaf(b, p, g, sgn) {
  const { lw, lbot, lh } = g, t = p.lt, sw = Math.min(p.sw, lw / 3), ytop = lbot + lh;
  const X = (a, c) => (sgn > 0 ? [a, c] : [-c, -a]);
  const box = (n, grp, m, xa, xb, ya, yb, za, zb) => b.box(n, grp, m, X(xa, xb), [ya, yb], [za, zb]);
  const fm = mk(p), z = [-t / 2, t / 2], x0 = GAP - t / 2 - HP, x1 = x0 + lw; // hinge axis sits t/2 inside the opening so a 90deg leaf clears the jamb
  box('Stile', 'Daun', fm, x0, x0 + sw, lbot, ytop, ...z);
  box('Stile', 'Daun', fm, x1 - sw, x1, lbot, ytop, ...z);
  const ix0 = x0 + sw, ix1 = x1 - sw;
  const midY = lbot + lh * 0.45;
  box('Rel', 'Daun', fm, ix0, ix1, lbot, lbot + sw, ...z);
  box('Rel', 'Daun', fm, ix0, ix1, ytop - sw, ytop, ...z);
  let zones = [[lbot + sw, ytop - sw, p.infill === 'kaca' ? 'kaca' : p.infill === 'solid' ? 'solid' : 'kaca']];
  if (p.infill === 'kacaAtas') {
    box('Rel', 'Daun', fm, ix0, ix1, midY, midY + sw, ...z);
    zones = [[lbot + sw, midY, 'solid'], [midY + sw, ytop - sw, 'kaca']];
  }
  for (const [ya, yb, kind] of zones) {
    if (kind === 'solid') { box('Panel solid', 'Daun', 'multipleks', ix0, ix1, ya, yb, -9, 9); continue; }
    const mw = 24, nx = p.mx + 1, ny = p.my + 1;
    const pw = (ix1 - ix0 - p.mx * mw) / nx, ph = (yb - ya - p.my * mw) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const xa = ix0 + i * (pw + mw), yy = ya + j * (ph + mw);
      box('Kaca', 'Daun', 'kaca', xa, xa + pw, yy, yy + ph, -3, 3);
      if (i < p.mx) box('Sekat', 'Daun', fm, xa + pw, xa + pw + mw, yy, yy + ph, ...z);
      if (j < p.my) box('Sekat', 'Daun', fm, xa, xa + pw, yy + ph, yy + ph + mw, ...z);
      if (i < p.mx && j < p.my) box('Sekat', 'Daun', fm, xa + pw, xa + pw + mw, yy + ph, yy + ph + mw, ...z);
    }
  }
  const hy = lh > 1200 ? [lbot + 150, (lbot + ytop) / 2, ytop - 150] : [lbot + 150, ytop - 150];
  for (const y of hy) box('Engsel', 'Hardware', 'hardware', x0, x0 + 30, y - 50, y + 50, t / 2, t / 2 + HP);
  const gy = Math.min(Math.max(lbot + 1000, lbot + 300), ytop - 200);
  box('Handle', 'Hardware', 'hardware', x1 - sw / 2 - 120, x1 - sw / 2 + 10, gy - 10, gy + 10, t / 2, t / 2 + HAND);
}

export default {
  id: 'ics-bukaan', layer: 'A-DOOR', name: 'ICS-Bukaan', code: 'BKN', phase: 'F2', description: 'Pintu dan jendela: kusen, daun, ayunan, kaca.',
  icon: '<rect x="5" y="3" width="14" height="18"/><path d="M5 21h14M12 3v18M15 12h.01"/><path d="M5 3l7 2.5V21"/>',
  schema, motion: 'angle',
  presets: [
    { name: 'Pintu kamar 90', params: {} },
    { name: 'Pintu ganda kaca', params: { w: 1600, leaves: 'double', infill: 'kacaAtas', mat: 'alu', angle: 35 } },
    { name: 'Jendela 2 daun', params: { type: 'jendela', w: 1200, h: 1200, leaves: 'double', infill: 'kaca', mx: 1, my: 1, mat: 'alu' } },
    { name: 'Pintu terbuka 70°', params: { angle: 70, hinge: 'right', threshold: true } },
  ],
  generate(p) {
    const b = new Builder(), g = geo(p), { y0 } = g;
    const fm = mk(p), z = [-p.fd / 2, p.fd / 2], ox = p.w / 2 + p.fw;
    b.box('Kusen tegak', 'Kusen', fm, [-ox, -p.w / 2], [y0, y0 + p.h], z);
    b.box('Kusen tegak', 'Kusen', fm, [p.w / 2, ox], [y0, y0 + p.h], z);
    b.box('Kusen atas', 'Kusen', fm, [-ox, ox], [y0 + p.h, y0 + p.h + p.fw], z);
    if (!g.door) b.box('Kusen bawah', 'Kusen', fm, [-ox, ox], [y0 - p.fw, y0], z);
    else if (p.threshold) b.box('Ambang', 'Kusen', fm, [-p.w / 2, p.w / 2], [0, 15], z);
    const a = p.angle, d = p.dir === 'out' ? 1 : -1;
    const place = (sgn) => {
      const lb = new Builder();
      leaf(lb, p, g, sgn);
      b.merge(lb.parts, sgn > 0 && g.nLeaf === 2 ? 'Daun kiri' : sgn < 0 && g.nLeaf === 2 ? 'Daun kanan' : 'Daun', [sgn * (-p.w / 2 + p.lt / 2 + HP), 0, 0], -sgn * d * a);
    };
    if (g.nLeaf === 2) { place(1); place(-1); } else place(p.hinge === 'left' ? 1 : -1);
    if (p.wall) {
      const m = p.wm, top = y0 + p.h + p.fw, bot = g.door ? 0 : y0 - p.fw, wz = z;
      b.box('Dinding', 'Dinding', 'dinding', [-ox - m, -ox], [g.door ? 0 : bot - Math.min(m, bot), top + m], wz);
      b.box('Dinding', 'Dinding', 'dinding', [ox, ox + m], [g.door ? 0 : bot - Math.min(m, bot), top + m], wz);
      b.box('Dinding', 'Dinding', 'dinding', [-ox, ox], [top, top + m], wz);
      if (!g.door) b.box('Dinding', 'Dinding', 'dinding', [-ox, ox], [bot - Math.min(m, bot), bot], wz);
    }
    return b.parts;
  },
  envelope(p) {
    const g = geo(p), ox = p.w / 2 + p.fw + (p.wall ? p.wm : 0), a = (p.angle * Math.PI) / 180;
    const face = p.lt / 2 + HAND + 1;
    const zx = Math.max(p.fd / 2, g.lw * Math.sin(a) + face);
    const top = g.y0 + p.h + p.fw + (p.wall ? p.wm : 0);
    return { x: [-ox - face, ox + face], y: [0, top], z: [-zx, zx] };
  },
};
