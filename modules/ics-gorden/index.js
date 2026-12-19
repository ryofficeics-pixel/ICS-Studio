import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group, openP } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Bukaan', [num('w', 'Lebar bentang rel', 2400, 600, 5000, 100), num('rodY', 'Tinggi rel dari lantai', 2500, 1800, 3000, 50), num('drop', 'Panjang kain', 2400, 800, 3200, 50), num('floor', 'Jarak kain ke lantai', 20, 0, 150, 5)]),
  group('typ', 'Jenis', [sel('kind', 'Jenis', 'gorden', [['gorden', 'Gorden berlipat'], ['kerai', 'Kerai gulung'], ['venetian', 'Kerai venetian']]), sel('panels', 'Jumlah daun gorden', 2, [[1, '1 daun'], [2, '2 daun (belah tengah)']])]),
  group('fold', 'Lipatan', [num('full', 'Kepenuhan kain', 2, 1.4, 3, 0.1, '×'), num('pitch', 'Jarak lipatan', 150, 80, 300, 10), num('tilt', 'Kemiringan bilah (venetian)', 30, 0, 80, 5, '°'), num('slat', 'Jarak bilah (venetian)', 25, 15, 60, 1)]),
  group('rod', 'Rel', [num('rd', 'Diameter rel', 25, 16, 40, 1), bool('brk', 'Bracket rel', true), openP('Buka gorden / kerai')]),
] };
const FT = 6; // fabric thickness
const off = (p) => 80 + (p.pitch * p.full) / 4; // rod centre offset from wall, leaves room for the fold depth

// Zigzag fabric: vertices every half pitch, alternating between z0 and z0+dz; one thin panel per edge.
function fold(b, p, x0, x1, w0 = x1 - x0) {
  const w = w0, ws = x1 - x0, nf = Math.max(1, Math.round(w / p.pitch)), half = ws / nf / 2, seg = (w / nf) * p.full / 2; // closed pitch fixes the fabric length; opening bunches it into deeper folds
  const dz = Math.sqrt(Math.max(0, seg * seg - half * half)), top = p.rodY - p.rd / 2 - 30, h = top - p.floor, zc = off(p) - dz / 2;
  for (let k = 0; k < 2 * nf; k++) {
    const za = zc + (k % 2) * dz, zb = zc + ((k + 1) % 2) * dz, len = Math.hypot(half, zb - za);
    b.rot('Kain gorden', 'Kain', 'kain', len, h, FT, [x0 + half * (k + 0.5), p.floor + h / 2, (za + zb) / 2], [0, (-Math.atan2(zb - za, half) * 180) / Math.PI, 0]);
  }
  b.box('Pita atas', 'Kain', 'kain', [x0, x1], [top - 80, top], [off(p) - 3, off(p) + 3]);
}

export default {
  id: 'ics-gorden', layer: 'A-FURN', name: 'ICS-Gorden', code: 'GRD', phase: 'F5', description: 'Gorden berlipat, kerai gulung, venetian, dengan rel.',
  icon: '<path d="M3 4h18M5 4v16M19 4v16M5 8c3 2 3 6 0 8M19 8c-3 2-3 6 0 8M9 4v16M15 4v16"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Gorden 2 daun', params: {} },
    { name: 'Gorden 1 daun jendela', params: { w: 1400, drop: 1600, rodY: 2300, panels: 1 } },
    { name: 'Kerai gulung', params: { kind: 'kerai', w: 1200, drop: 1800 } },
    { name: 'Venetian', params: { kind: 'venetian', w: 1200, drop: 1500, tilt: 40 } },
  ],
  generate(p) {
    const b = new Builder(), W = p.w, lift = ((p.rodY - 25 - p.floor - 130) * p.open) / 100; // blinds raise toward the headrail
    if (p.kind === 'gorden') {
      b.cyl('Rel gorden', 'Rel', 'logam', p.rd, [p.rodY - W / 2 - 60, p.rodY + W / 2 + 60], 0, off(p), [0, 0, 90]);
      const k = 1 - (0.85 * p.open) / 100;
      if (p.panels === 2) { fold(b, p, -W / 2, -W / 2 + (W / 2) * k, W / 2); fold(b, p, W / 2 - (W / 2) * k, W / 2, W / 2); } else fold(b, p, -W / 2, -W / 2 + W * k, W);
    } else if (p.kind === 'kerai') {
      b.cyl('Tabung kerai', 'Rel', 'logam', 45, [p.rodY - 25 - W / 2, p.rodY - 25 + W / 2], 0, off(p), [0, 0, 90]);
      b.box('Kain kerai', 'Kain', 'kain', [-W / 2, W / 2], [p.floor + 30 + lift, p.rodY - 25], [off(p) + 24, off(p) + 24 + 3]);
      b.box('Batang bawah', 'Rel', 'logam', [-W / 2, W / 2], [p.floor + lift, p.floor + 30 + lift], [off(p) + 18, off(p) + 34]);
    } else {
      b.box('Headrail', 'Rel', 'logam', [-W / 2, W / 2], [p.rodY - 50, p.rodY], [off(p) - 25, off(p) + 25]);
      const n = Math.max(2, Math.floor((p.rodY - 50 - p.floor - lift - 20) / p.slat));
      for (let i = 0; i < n; i++) b.rot('Bilah', 'Kain', 'logam', W - 40, 2, 45, [0, p.rodY - 50 - 10 - i * p.slat - 5, off(p)], [p.tilt, 0, 0]);
      b.box('Bottom rail', 'Rel', 'logam', [-W / 2, W / 2], [p.floor + lift, p.floor + 14 + lift], [off(p) - 25, off(p) + 25]);
    }
    if (p.brk && p.kind === 'gorden') for (const x of [-W / 2 - 40, 0, W / 2 + 40]) b.box('Bracket', 'Rel', 'hardware', [x - 15, x + 15], [p.rodY - 20, p.rodY + 20], [0, off(p) - p.rd / 2]);
    return b.parts;
  },
  envelope: (p) => ({ x: [-p.w / 2 - 70, p.w / 2 + 70], y: [0, p.rodY + 60], z: [-1, off(p) + (p.full * p.pitch) / 4 + 30] }),
};
