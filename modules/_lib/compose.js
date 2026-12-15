import { Builder, bounds } from '../../core/geometry/parts.js';

// Wall slab along local x (centred), y 0..H, thickness T centred on z=0, with rectangular openings
// ops = [{ a, b, y0, y1 }] (local x range and height range). Openings must not overlap.
export function wallWithOpenings(b, group, L, H, T, ops = []) {
  const z = [-T / 2, T / 2], sorted = [...ops].sort((p, q) => p.a - q.a);
  let cur = -L / 2;
  for (const o of sorted) {
    const a = Math.max(o.a, -L / 2), c = Math.min(o.b, L / 2);
    if (a - cur > 1) b.box('Dinding', group, 'dinding', [cur, a], [0, H], z);
    if (H - o.y1 > 1) b.box('Dinding', group, 'dinding', [a, c], [o.y1, H], z);
    if (o.y0 > 1) b.box('Dinding', group, 'dinding', [a, c], [0, o.y0], z);
    cur = c;
  }
  if (L / 2 - cur > 1) b.box('Dinding', group, 'dinding', [cur, L / 2], [0, H], z);
}

// Place a module's parts against an interior wall. wall: 'back' (z=-d/2), 'left' (x=-w/2), 'right' (x=+w/2).
// along = position along the wall (x for back, z for left/right). The module's back (env z min) touches the wall.
export function placeOnWall(b, mod, params, prefix, wall, along, room) {
  const parts = mod.generate(params), z0 = mod.envelope(params).z[0];
  if (wall === 'back') b.merge(parts, prefix, [along, 0, -room.d / 2 - z0], 0);
  else if (wall === 'left') b.merge(parts, prefix, [-room.w / 2 - z0, 0, along], 90);
  else b.merge(parts, prefix, [room.w / 2 + z0, 0, along], -90);
}

// Rotate (about Y, quarter turns) and slide a module so its footprint centre is at (x, z) but stays inside
// the room interior. Returns false when the footprint is larger than the room (nothing is added).
export function placeInRoom(b, mod, params, prefix, x, z, rotDeg, room) {
  const tmp = new Builder();
  tmp.merge(mod.generate(params), prefix, [0, 0, 0], rotDeg);
  const bb = bounds(tmp.parts), [w, d] = [bb.size[0], bb.size[2]];
  if (w > room.w || d > room.d) return false;
  const cx = (bb.min[0] + bb.max[0]) / 2, cz = (bb.min[2] + bb.max[2]) / 2;
  const clamp = (v, half, lim) => Math.max(-lim / 2 + half, Math.min(lim / 2 - half, v));
  const dx = clamp(x, w / 2, room.w) - cx, dz = clamp(z, d / 2, room.d) - cz;
  for (const p of tmp.parts) { p.pos = [p.pos[0] + dx, p.pos[1], p.pos[2] + dz].map((v) => Math.round(v * 100) / 100); b.parts.push(p); }
  return true;
}
