// Part model + geometry math. All lengths in mm; x right, y up, z toward viewer; pos = part centre.
// part = { id, name, group, w, h, d, pos:[x,y,z], rot:[rx,ry,rz] (deg, XYZ order), material, qty, shape? ('box'|'cyl'|'bar') }
// bar part: w/h/d = bounding box of the path, plus { path (world polyline), pts (sharp), len (mm), dia, mark, type, mesh? }; rot is always [0,0,0].
import { mat, MATERIALS } from '../schema/materials.js';
import { kgPerM } from '../struct/code.js';

const RAD = Math.PI / 180;
// Door angle (deg) for an open percentage: 110 deg at 100 %. Never exactly 90 on whole percents, so overlap checks stay meaningful.
export const swingDeg = (open) => open * 1.1;

export class Builder {
  constructor() {
    this.parts = [];
    this._n = new Map();
  }
  _id(name, group) {
    const base = `${group}.${name}`.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
    const n = (this._n.get(base) || 0) + 1;
    this._n.set(base, n);
    return `${base}-${n}`;
  }
  _push(name, group, material, w, h, d, pos, rot, shape) {
    if (!(w > 0 && h > 0 && d > 0)) throw new Error(`part "${name}": non-positive size ${w}x${h}x${d}`);
    const r = (v) => Math.round(v * 100) / 100;
    const p = { id: this._id(name, group), name, group, w: r(w), h: r(h), d: r(d), pos: pos.map(r), rot, material, qty: 1 };
    if (shape) p.shape = shape;
    this.parts.push(p);
    return p;
  }
  // Axis-aligned box from extents [min,max] per axis.
  box(name, group, material, [x0, x1], [y0, y1], [z0, z1]) {
    return this._push(name, group, material, x1 - x0, y1 - y0, z1 - z0, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [0, 0, 0]);
  }
  // Sized + positioned (centre) + rotated box.
  rot(name, group, material, w, h, d, pos, rot = [0, 0, 0]) {
    return this._push(name, group, material, w, h, d, pos, rot);
  }
  // Rotate every part added since index i by deg about the vertical axis through (hx,hz) (deg 0 = no-op). Swinging doors and gates.
  turn(i, hx, hz, deg) {
    const f = deg * RAD, c = Math.cos(f), s = Math.sin(f);
    for (const q of this.parts.slice(i)) {
      const rx = q.pos[0] - hx, rz = q.pos[2] - hz;
      q.pos = [hx + rx * c + rz * s, q.pos[1], hz - rx * s + rz * c].map((v) => Math.round(v * 100) / 100);
      if (deg) q.rot = composeYaw(q.rot, deg).map((v) => v || 0);
    }
    return this.parts[i];
  }
  // Translate every part added since index i (drawers, sliding leaves).
  slide(i, [dx, dy, dz]) {
    for (const q of this.parts.slice(i)) q.pos = [q.pos[0] + dx, q.pos[1] + dy, q.pos[2] + dz].map((v) => Math.round(v * 100) / 100);
  }
  // Box turned deg about the vertical axis through (hx,hz).
  hinged(name, group, material, xs, ys, zs, hx, hz, deg) {
    const i = this.parts.length;
    this.box(name, group, material, xs, ys, zs);
    return this.turn(i, hx, hz, deg);
  }
  // Vertical cylinder: diameter dia, y extent, centre (cx,cz).
  cyl(name, group, material, dia, [y0, y1], cx = 0, cz = 0, rot = [0, 0, 0]) {
    return this._push(name, group, material, dia, y1 - y0, dia, [cx, (y0 + y1) / 2, cz], rot, 'cyl');
  }
  // Box member between points a and b: local Z along a->b (length d), section sx (horizontal) x sy.
  member(name, group, material, a, b, sx, sy) {
    const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return this._push(name, group, material, sx, sy, Math.hypot(...v), [0, 1, 2].map((i) => (a[i] + b[i]) / 2), rotAlong(v));
  }
  // Rebar from a descriptor made by struct/rebar.js bar(); path points are world coordinates.
  bar(name, group, b, { material = 'tulangan', mesh = false } = {}) {
    const mn = [0, 1, 2].map((i) => Math.min(...b.path.map((q) => q[i])) - b.dia / 2), mx = [0, 1, 2].map((i) => Math.max(...b.path.map((q) => q[i])) + b.dia / 2);
    const p = this._push(name, group, material, mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2], mn.map((v, i) => (v + mx[i]) / 2), [0, 0, 0], 'bar');
    Object.assign(p, { dia: b.dia, path: b.path, pts: b.pts, len: b.len, mark: b.mark, type: b.type });
    if (mesh) p.mesh = true;
    return p;
  }
  // Append another module's parts with an offset (and optional rotation about Y, deg) and id/group prefix.
  merge(parts, prefix, [ox, oy, oz] = [0, 0, 0], ry = 0) {
    const c = Math.cos(ry * RAD), s = Math.sin(ry * RAD);
    for (const p of parts) {
      const [x, y, z] = p.pos;
      const q = { ...p, id: `${prefix}.${p.id}`, group: `${prefix}`, pos: [x * c + z * s + ox, y + oy, -x * s + z * c + oz].map((v) => Math.round(v * 100) / 100) };
      if (ry) q.rot = composeYaw(p.rot, ry);
      this.parts.push(q);
    }
  }
}

// Rotating an object by yaw (about world Y) then its own XYZ euler: use matrix -> euler (XYZ).
function composeYaw(rot, yaw) {
  return eulerFromM(mulM(rotY(yaw), eulerM(rot)));
}
// three.js XYZ euler (deg) from a rotation matrix.
function eulerFromM(m) {
  const y = Math.asin(Math.max(-1, Math.min(1, m[0][2])));
  let x, z;
  if (Math.abs(m[0][2]) < 0.9999999) { x = Math.atan2(-m[1][2], m[2][2]); z = Math.atan2(-m[0][1], m[0][0]); }
  else { x = Math.atan2(m[2][1], m[1][1]); z = 0; }
  return [x, y, z].map((v) => Math.round((v / RAD) * 1000) / 1000);
}
// Euler (deg) turning local +Z onto direction u, with local X kept horizontal.
export function rotAlong(u) {
  const n = Math.hypot(...u), Z = u.map((v) => v / n);
  let X = [Z[2], 0, -Z[0]]; // cross(up, Z)
  const xn = Math.hypot(...X);
  X = xn < 1e-6 ? [1, 0, 0] : X.map((v) => v / xn);
  const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
  return eulerFromM([[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]]);
}
const rotY = (d) => { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
const mulM = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
// three.js Euler XYZ rotation matrix = Rx * Ry * Rz.
export function eulerM([rx, ry, rz]) {
  const [a, b, c] = [rx, ry, rz].map((v) => v * RAD);
  const Rx = [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
  const Ry = [[Math.cos(b), 0, Math.sin(b)], [0, 1, 0], [-Math.sin(b), 0, Math.cos(b)]];
  const Rz = [[Math.cos(c), -Math.sin(c), 0], [Math.sin(c), Math.cos(c), 0], [0, 0, 1]];
  return mulM(Rx, mulM(Ry, Rz));
}

// World-space corners of a part.
export function corners(p) {
  const m = eulerM(p.rot || [0, 0, 0]);
  const out = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const v = [(sx * p.w) / 2, (sy * p.h) / 2, (sz * p.d) / 2];
    out.push([0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2] + p.pos[i]));
  }
  return out;
}

export function bounds(parts) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (const c of corners(p)) for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], c[i]); max[i] = Math.max(max[i], c[i]); }
  return { min, max, size: max.map((v, i) => v - min[i]) };
}

export const sortedDims = (p) => [p.w, p.h, p.d].sort((a, b) => b - a);
export const areaM2 = (p) => { const [a, b] = sortedDims(p); return (a * b) / 1e6; };
export const volumeM3 = (p) => (p.shape === 'cyl' ? (Math.PI / 4) * p.w * p.d * p.h : p.w * p.h * p.d) / 1e9;
export const lengthM = (p) => sortedDims(p)[0] / 1e3;

// Quantity of one part (x qty) in the unit its material is priced by.
export function measure(p) {
  if (p.shape === 'bar') return { unit: 'kg', value: ((p.len / 1000) * kgPerM(p.dia)) * p.qty };
  const m = mat(p.material);
  const per = m.kind === 'sheet' ? areaM2(p) : m.kind === 'solid' ? volumeM3(p) : m.kind === 'linear' ? lengthM(p) : 1;
  return { unit: m.unit, value: per * p.qty };
}

export function validateParts(parts) {
  const errs = [];
  const ids = new Set();
  if (!Array.isArray(parts) || !parts.length) return ['no parts'];
  for (const p of parts) {
    if (!p.id || ids.has(p.id)) errs.push(`duplicate/empty id ${p.id}`);
    ids.add(p.id);
    if (!p.name || !p.group) errs.push(`${p.id}: missing name/group`);
    for (const k of ['w', 'h', 'd']) if (!(p[k] > 0) || !Number.isFinite(p[k])) errs.push(`${p.id}: bad ${k}=${p[k]}`);
    if (!Array.isArray(p.pos) || p.pos.length !== 3 || p.pos.some((v) => !Number.isFinite(v))) errs.push(`${p.id}: bad pos`);
    if (!Array.isArray(p.rot) || p.rot.length !== 3 || p.rot.some((v) => !Number.isFinite(v))) errs.push(`${p.id}: bad rot`);
    if (!Number.isInteger(p.qty) || p.qty < 1) errs.push(`${p.id}: bad qty`);
    if (!MATERIALS[p.material]) errs.push(`${p.id}: unknown material ${p.material}`);
  }
  return errs;
}

// AABB of box parts whose rotation is a multiple of 90 deg (exact); other parts are not checked.
const quarter = (p) => !p.shape && (p.rot || [0, 0, 0]).every((r) => Math.abs(r / 90 - Math.round(r / 90)) < 1e-4);

// Penetration overlaps (> tol mm on every axis). Returns [idA, idB, depth] list.
export function findOverlaps(parts, tol = 1) {
  const bx = parts.filter(quarter).map((p) => ({ id: p.id, ...bounds([p]) }));
  const out = [];
  for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) {
    const a = bx[i], b = bx[j];
    const ov = [0, 1, 2].map((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]));
    if (ov.every((v) => v > tol)) out.push([a.id, b.id, Math.min(...ov)]);
  }
  return out;
}
