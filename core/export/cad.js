// Mesh export for SketchUp (OBJ) and AutoCAD (DXF 3DFACE). Pure functions, mm, Z-up (X=x, Y=-z, Z=y).
import { eulerM } from '../geometry/parts.js';
import { project, VIEWS } from '../elevation/elevation.js';

const SEG = 16; // shortcut: cylinders are 16-sided prisms, raise SEG if a finer circle is needed
const BOX_FACES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];

function localVerts(p) {
  const out = [];
  if (p.shape === 'cyl') {
    for (const y of [-p.h / 2, p.h / 2]) for (let i = 0; i < SEG; i++) { const a = (2 * Math.PI * i) / SEG; out.push([(p.w / 2) * Math.cos(a), y, (p.d / 2) * Math.sin(a)]); }
  } else for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push([(sx * p.w) / 2, (sy * p.h) / 2, (sz * p.d) / 2]);
  return out;
}
function localFaces(p) {
  if (p.shape !== 'cyl') return BOX_FACES;
  const f = [[...Array(SEG).keys()], [...Array(SEG).keys()].map((i) => i + SEG)];
  for (let i = 0; i < SEG; i++) { const j = (i + 1) % SEG; f.push([i, j, j + SEG, i + SEG]); }
  return f;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// -> [{id,name,group,verts:[[x,y,z]],faces:[[idx...]]}] in CAD axes, faces wound outward.
export function toMesh(parts) {
  return parts.map((p) => {
    const m = eulerM(p.rot || [0, 0, 0]);
    const w = localVerts(p).map((v) => [0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2] + p.pos[i]));
    const c = w.reduce((s, v) => [s[0] + v[0] / w.length, s[1] + v[1] / w.length, s[2] + v[2] / w.length], [0, 0, 0]);
    const faces = localFaces(p).map((f) => {
      const n = cross(sub(w[f[1]], w[f[0]]), sub(w[f[2]], w[f[0]]));
      return dot(n, sub(w[f[0]], c)) < 0 ? [...f].reverse() : f;
    });
    return { id: p.id, name: p.name, group: p.group, verts: w.map(([x, y, z]) => [x, -z, y]), faces };
  });
}

const n3 = (v) => v.map((q) => Math.round(q * 1000) / 1000).join(' ');
const tag = (s) => String(s).replace(/\s+/g, '_');

export function toOBJ(parts, title = 'ICS Studio') {
  const L = [`# ${title}, units: mm, Z-up`];
  let base = 0;
  for (const o of toMesh(parts)) {
    L.push(`g ${tag(o.group || 'part')}`, `o ${tag(o.id)}`);
    for (const v of o.verts) L.push(`v ${n3(v)}`);
    for (const f of o.faces) L.push(`f ${f.map((i) => i + 1 + base).join(' ')}`);
    base += o.verts.length;
  }
  return L.join('\n') + '\n';
}

const layerName = (g) => String(g || 'PART').toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 31) || 'PART';

// DXF R12 ASCII; each face -> one or more 3DFACE (n-gons fan-triangulated).
export function toDXF(parts) {
  const meshes = toMesh(parts);
  const layers = [...new Set(meshes.map((o) => layerName(o.group)))];
  const L = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES',
    '0', 'TABLE', '2', 'LTYPE', '70', '1', '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0', '0', 'ENDTAB',
    '0', 'TABLE', '2', 'LAYER', '70', String(layers.length)];
  layers.forEach((l, i) => L.push('0', 'LAYER', '2', l, '70', '0', '62', String((i % 6) + 1), '6', 'CONTINUOUS'));
  L.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
  for (const o of meshes) {
    const lay = layerName(o.group);
    for (const f of o.faces) {
      for (let k = 1; k < f.length - 1; k++) {
        const q = [f[0], f[k], f[k + 1], f[k + 1]].map((i) => o.verts[i]);
        L.push('0', '3DFACE', '8', lay);
        q.forEach((v, j) => L.push(String(10 + j), String(Math.round(v[0] * 1000) / 1000), String(20 + j), String(Math.round(v[1] * 1000) / 1000), String(30 + j), String(Math.round(v[2] * 1000) / 1000)));
      }
    }
  }
  L.push('0', 'ENDSEC', '0', 'EOF');
  return L.join('\n') + '\n';
}

// DXF R12 2D linework: each chosen view becomes closed outlines (part silhouettes) on the part's group layer,
// views laid side by side with a title (layer VIEW). Y is flipped so DXF is Y-up. mm.
// shortcut: silhouettes are convex hulls with no hidden-line removal; fine for plans/elevations, upgrade for exact edges.
export function toDXF2D(parts, views, title = '') {
  const L = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC'];
  const ents = [];
  const layers = new Set(['VIEW']);
  const num = (v) => String(Math.round(v * 1000) / 1000);
  const line = (lay, a, b) => ents.push('0', 'LINE', '8', lay, '10', num(a[0]), '20', num(a[1]), '30', '0', '11', num(b[0]), '21', num(b[1]), '31', '0');
  let ox = 0;
  for (const v of views) {
    const { items, box } = project(parts, v);
    const dx = ox - box.x0, dy = box.y1;
    for (const it of items) {
      const lay = layerName(parts.find((q) => q.id === it.id)?.group);
      layers.add(lay);
      it.poly.forEach((q, i) => { const r = it.poly[(i + 1) % it.poly.length]; line(lay, [q[0] + dx, dy - q[1]], [r[0] + dx, dy - r[1]]); });
    }
    const h = Math.max(30, (box.y1 - box.y0) / 25);
    ents.push('0', 'TEXT', '8', 'VIEW', '10', num(ox), '20', num(-h * 2), '30', '0', '40', num(h), '1', `${title} ${VIEWS[v]}`.trim());
    ox += box.x1 - box.x0 + Math.max(300, (box.x1 - box.x0) * 0.15);
  }
  L.push('0', 'SECTION', '2', 'TABLES',
    '0', 'TABLE', '2', 'LTYPE', '70', '1', '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0', '0', 'ENDTAB',
    '0', 'TABLE', '2', 'LAYER', '70', String(layers.size));
  [...layers].forEach((l, i) => L.push('0', 'LAYER', '2', l, '70', '0', '62', String((i % 6) + 1), '6', 'CONTINUOUS'));
  L.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...ents, '0', 'ENDSEC', '0', 'EOF');
  return L.join('\n') + '\n';
}
