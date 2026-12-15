// Mesh export for SketchUp (OBJ) and AutoCAD (DXF 3DFACE). Pure functions, mm, Z-up (X=x, Y=-z, Z=y).
import { eulerM } from '../geometry/parts.js';
import { project, VIEWS } from '../elevation/elevation.js';
import { mat } from '../schema/materials.js';
import { pickScale } from './sheet.js';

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

// Layer = <module layer prefix per ICS-ENG-CAD-STD-001 §15, e.g. A-FURN>-<GROUP>; ByLayer colours.
const layerName = (g, prefix = 'A-FURN') => `${prefix}-${String(g || 'PART').toUpperCase().replace(/[^A-Z0-9]+/g, '')}`.slice(0, 31);
const ACI = { 'A-DIMS': 3, 'A-TEXT': 7 }; // dimensions green, text black/white; parts cycle through the rest
const aci = (l, i) => ACI[l] ?? [5, 4, 6, 2, 1, 8][i % 6];

// DXF R12 ASCII; each face -> one or more 3DFACE (n-gons fan-triangulated).
export function toDXF(parts, prefix) {
  const meshes = toMesh(parts);
  const layers = [...new Set(meshes.map((o) => layerName(o.group, prefix)))];
  const L = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES',
    '0', 'TABLE', '2', 'LTYPE', '70', '1', '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0', '0', 'ENDTAB',
    '0', 'TABLE', '2', 'LAYER', '70', String(layers.length)];
  layers.forEach((l, i) => L.push('0', 'LAYER', '2', l, '70', '0', '62', String(aci(l, i)), '6', 'CONTINUOUS'));
  L.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
  for (const o of meshes) {
    const lay = layerName(o.group, prefix);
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

// DXF R12 2D linework, model space 1:1 in mm, Y-up. Views side by side; silhouettes on <prefix>-<GROUP> layers,
// overall dimensions on A-DIMS and view titles on A-TEXT, text sized for the chosen standard print scale (2.5 mm printed).
// shortcut: silhouettes are convex hulls with no hidden-line removal; dimensions are LINE+TEXT, not DIMENSION entities.
export function toDXF2D(parts, views, title = '', prefix) {
  const L = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC'];
  const ents = [], layers = new Set(['A-DIMS', 'A-TEXT']);
  const num = (v) => String(Math.round(v * 1000) / 1000);
  const line = (lay, a, b) => ents.push('0', 'LINE', '8', lay, '10', num(a[0]), '20', num(a[1]), '30', '0', '11', num(b[0]), '21', num(b[1]), '31', '0');
  const text = (lay, x, y, h, str, rot = 0) => ents.push('0', 'TEXT', '8', lay, '10', num(x), '20', num(y), '30', '0', '40', num(h), '1', str, ...(rot ? ['50', String(rot)] : []));
  const pr = views.map((v) => ({ v, ...project(parts, v) }));
  const den = pickScale(pr.map((q) => ({ w: q.box.x1 - q.box.x0, h: q.box.y1 - q.box.y0 })), 380, 200, 14);
  const th = 2.5 * den, gap = 14 * den;
  let ox = 0;
  for (const { v, items, box } of pr) {
    const dx = ox - box.x0, dy = box.y1, w = box.x1 - box.x0, h = box.y1 - box.y0;
    for (const it of items) {
      const lay = layerName(parts.find((q) => q.id === it.id)?.group, prefix);
      layers.add(lay);
      it.poly.forEach((q, i) => { const r = it.poly[(i + 1) % it.poly.length]; line(lay, [q[0] + dx, dy - q[1]], [r[0] + dx, dy - r[1]]); });
    }
    if (v === 'front' || v === 'side' || v === 'top') { // overall dimensions, 6 mm printed off the drawing
      const o = 6 * den, t = 1.2 * den;
      line('A-DIMS', [ox, -o], [ox + w, -o]); line('A-DIMS', [ox, -o - t], [ox, -o + t]); line('A-DIMS', [ox + w, -o - t], [ox + w, -o + t]);
      text('A-DIMS', ox + w / 2 - (String(Math.round(w)).length * th) / 4, -o + th * 0.4, th, String(Math.round(w)));
      line('A-DIMS', [ox - o, 0], [ox - o, h]); line('A-DIMS', [ox - o - t, 0], [ox - o + t, 0]); line('A-DIMS', [ox - o - t, h], [ox - o + t, h]);
      text('A-DIMS', ox - o - th * 0.4, h / 2 - (String(Math.round(h)).length * th) / 4, th, String(Math.round(h)), 90);
    }
    text('A-TEXT', ox, -14 * den - th, th * 1.2, `${title} ${VIEWS[v]}  1:${den}`.trim());
    ox += w + gap;
  }
  L.push('0', 'SECTION', '2', 'TABLES',
    '0', 'TABLE', '2', 'LTYPE', '70', '1', '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0', '0', 'ENDTAB',
    '0', 'TABLE', '2', 'LAYER', '70', String(layers.size));
  [...layers].forEach((l, i) => L.push('0', 'LAYER', '2', l, '70', '0', '62', String(aci(l, i)), '6', 'CONTINUOUS'));
  L.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...ents, '0', 'ENDSEC', '0', 'EOF');
  return L.join('\n') + '\n';
}

// COLLADA 1.4.1 for SketchUp: one geometry per material (colours kept), metres, Z-up. Glass-like materials get alpha.
export function toDAE(parts, title = 'ICS Studio') {
  const by = new Map();
  for (const o of toMesh(parts)) { const m = parts.find((q) => q.id === o.id).material; if (!by.has(m)) by.set(m, []); by.get(m).push(o); }
  const f6 = (v) => (Math.round((v / 1000) * 1e6) / 1e6).toString();
  const fx = [], mt = [], gs = [], nd = [];
  for (const [k, objs] of by) {
    const c = mat(k), [r, g, b] = [1, 3, 5].map((i) => (parseInt(c.color.slice(i, i + 2), 16) / 255).toFixed(3)), a = c.alpha ?? 1;
    const pos = [], vc = [], idx = [];
    let n = 0;
    for (const o of objs) {
      for (const v of o.verts) pos.push(f6(v[0]), f6(v[1]), f6(v[2]));
      for (const f of o.faces) { vc.push(f.length); idx.push(...f.map((i) => i + n)); }
      n += o.verts.length;
    }
    fx.push(`<effect id="fx-${k}"><profile_COMMON><technique sid="c"><lambert><diffuse><color>${r} ${g} ${b} ${a}</color></diffuse><transparency><float>${a}</float></transparency></lambert></technique></profile_COMMON></effect>`);
    mt.push(`<material id="mat-${k}" name="${c.label.replace(/[<>&"]/g, '')}"><instance_effect url="#fx-${k}"/></material>`);
    gs.push(`<geometry id="g-${k}"><mesh><source id="g-${k}-p"><float_array id="g-${k}-a" count="${pos.length}">${pos.join(' ')}</float_array><technique_common><accessor source="#g-${k}-a" count="${n}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source><vertices id="g-${k}-v"><input semantic="POSITION" source="#g-${k}-p"/></vertices><polylist material="m" count="${vc.length}"><input semantic="VERTEX" source="#g-${k}-v" offset="0"/><vcount>${vc.join(' ')}</vcount><p>${idx.join(' ')}</p></polylist></mesh></geometry>`);
    nd.push(`<node id="n-${k}" name="${c.label.replace(/[<>&"]/g, '')}"><instance_geometry url="#g-${k}"><bind_material><technique_common><instance_material symbol="m" target="#mat-${k}"/></technique_common></bind_material></instance_geometry></node>`);
  }
  return `<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><contributor><authoring_tool>${title.replace(/[<>&"]/g, '')}</authoring_tool></contributor><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset><library_effects>${fx.join('')}</library_effects><library_materials>${mt.join('')}</library_materials><library_geometries>${gs.join('')}</library_geometries><library_visual_scenes><visual_scene id="s">${nd.join('')}</visual_scene></library_visual_scenes><scene><instance_visual_scene url="#s"/></scene></COLLADA>\n`;
}
