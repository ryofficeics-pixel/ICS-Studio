import { swingDeg } from '../../core/geometry/parts.js';
// Shared carcass generator: sides, top/bottom, back, dividers, shelves, drawers, doors, handles, plinth.
// Cabinet centre-x = ox, floor = oy, centre-z = oz; overall depth d includes handle projection.
const HP = 14; // handle projection (mm)

export function cabinet(b, o) {
  const { w: W, h: H, d: D, t = 18, plinth: P = 80, back = true, backT = 6, columns = 1, shelves = 0, drawers = 0, drawerH = 180, doors = 'none', handles = true, ox = 0, oy = 0, oz = 0, grp = (n) => n, body = 'mdf', front = 'mdf', open = 0 } = o;
  const X0 = ox - W / 2, X1 = ox + W / 2, Wi = W - 2 * t;
  const n = Math.max(1, Math.min(columns, Math.floor((Wi + t) / (150 + t))));
  const cw = (Wi - (n - 1) * t) / n;
  const yB = oy + P + t, yT = oy + H - t, Hi = yT - yB;
  const nd = Math.max(0, Math.min(drawers, Math.floor((Hi * 0.7) / drawerH)));
  const yz = yB + nd * drawerH, Hz = yT - yz;
  const useDoors = doors !== 'none' && Hz >= 80;
  const hasFront = nd > 0 || useDoors;
  const hp = handles && hasFront ? HP : 0;
  const zb = oz - D / 2, zf = oz + D / 2 - hp, zc = hasFront ? zf - t : zf;
  const zi0 = zb + (back ? backT : 0);

  b.box('Sisi', grp('Rangka'), body, [X0, X0 + t], [oy, oy + H], [zb, zc]);
  b.box('Sisi', grp('Rangka'), body, [X1 - t, X1], [oy, oy + H], [zb, zc]);
  b.box('Atap', grp('Rangka'), body, [X0 + t, X1 - t], [oy + H - t, oy + H], [zb, zc]);
  b.box('Alas', grp('Rangka'), body, [X0 + t, X1 - t], [oy + P, yB], [zb, zc]);
  if (back) b.box('Panel belakang', grp('Rangka'), 'multipleks', [X0 + t, X1 - t], [yB, yT], [zb, zb + backT]);
  if (P > 0) b.box('Plinth', grp('Plinth'), body, [X0 + t, X1 - t], [oy, oy + P], [zc - 50 - t, zc - 50]);

  for (let i = 0; i < n; i++) {
    const cl = X0 + t + i * (cw + t), cr = cl + cw;
    if (i > 0) b.box('Sekat', grp('Rangka'), body, [cl - t, cl], [yB, yT], [zi0, zc]);
    const L = (i === 0 ? X0 : cl - t / 2) + 1.5, R = (i === n - 1 ? X1 : cr + t / 2) - 1.5;

    for (let k = 0; k < nd; k++) {
      const ya = yB + k * drawerH, yb = ya + 20, yt = ya + drawerH - 20, dd = zc - zi0 - 30, i0 = b.parts.length;
      b.box('Muka laci', grp('Laci'), front, [L, R], [ya + 1.5, ya + drawerH - 1.5], [zc, zf]);
      b.box('Sisi laci', grp('Laci'), 'multipleks', [cl + 13, cl + 25], [yb, yt], [zc - dd, zc]);
      b.box('Sisi laci', grp('Laci'), 'multipleks', [cr - 25, cr - 13], [yb, yt], [zc - dd, zc]);
      b.box('Belakang laci', grp('Laci'), 'multipleks', [cl + 25, cr - 25], [yb, yt], [zc - dd, zc - dd + 12]);
      b.box('Alas laci', grp('Laci'), 'multipleks', [cl + 25, cr - 25], [yb, yb + 8], [zc - dd + 12, zc]);
      if (hp) { const hw = Math.min(160, (R - L) * 0.5), xc = (L + R) / 2, yc = ya + drawerH / 2; b.box('Handle', grp('Handle'), 'hardware', [xc - hw / 2, xc + hw / 2], [yc - 6, yc + 6], [zf, zf + hp]); }
      if (open) b.slide(i0, [0, 0, (open / 100) * dd * 0.7]);
    }

    const s = Hz >= 60 ? Math.max(0, Math.min(shelves, Math.floor((Hz - 30) / (t + 30)))) : 0;
    const g = (Hz - s * t) / (s + 1);
    for (let k = 0; k < s; k++) {
      const y = yz + g * (k + 1) + t * k;
      b.box('Rak', grp('Rak'), body, [cl, cr], [y, y + t], [zi0, zc]);
    }

    if (useDoors) {
      const ya = yz + 1.5, yb = oy + H - 1.5, yc = (ya + yb) / 2;
      // hinge 'L' or 'R'; pivot at the centre of the leaf end so an open leaf stays in its own bay
      const door = (xa, xb, hx, hinge) => {
        const i0 = b.parts.length;
        b.box('Pintu', grp('Pintu'), front, [xa, xb], [ya, yb], [zc, zf]);
        if (hp) b.box('Handle', grp('Handle'), 'hardware', [hx - 6, hx + 6], [yc - 70, yc + 70], [zf, zf + hp]);
        if (open) b.turn(i0, hinge === 'L' ? xa + t / 2 : xb - t / 2, (zc + zf) / 2, hinge === 'L' ? -swingDeg(open) : swingDeg(open));
      };
      if (doors === 'double' && R - L > 300) {
        const m = (L + R) / 2;
        door(L, m - 1.5, m - 30, 'L'); door(m + 1.5, R, m + 30, 'R');
      } else door(L, R, R - 30, 'L');
    }
  }
  return b;
}
