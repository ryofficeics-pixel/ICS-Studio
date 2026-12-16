// Factory for beam-type modules (balok, sloof, ring balok): same engine, different defaults and minimum sizes.
import { Builder, bounds } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';
import { designBeam } from '../../core/struct/design.js';
import { LIVE, GAMMA_C } from '../../core/struct/code.js';
import { beamParts, beamInfo, MUTU, COVERS, LIVES, NOTE } from './struct.js';

export function beamModule({ id, name, code, layer, description, icon, d, presets, dsList, minDia = 10, minN = 2, loadNote }) {
  const schema = { groups: [
    group('span', 'Bentang dan tumpuan', [
      num('L', 'Bentang as ke as', d.L, 1000, 9000, 100), num('sw', 'Lebar tumpuan (kolom/dinding)', d.sw ?? 300, 150, 600, 50),
      sel('support', 'Kondisi tumpuan', d.support, Object.entries({ sederhana: 'Sederhana (dua tumpuan)', satu: 'Menerus satu ujung', dua: 'Menerus dua ujung', kantilever: 'Kantilever' })),
    ]),
    group('load', 'Beban', [
      num('trib', 'Lebar pikul dak', d.trib, 0, 8, 0.5, 'm'), num('slabT', 'Tebal dak yang dipikul (0 = tanpa dak)', d.slabT, 0, 300, 10),
      sel('fungsi', 'Fungsi ruang (beban hidup)', d.fungsi, LIVES), num('wDL', loadNote || 'Beban garis tambahan (dinding dll.)', d.wDL, 0, 40, 0.5, 'kN/m'),
    ]),
    group('size', 'Ukuran minimum (otomatis membesar bila perlu)', [
      num('minB', 'Lebar minimum', d.minB, 100, 600, 50), num('minH', 'Tinggi minimum', d.minH, 100, 1200, 50),
      sel('ds', 'Diameter begel', d.ds ?? 0, [[0, 'Otomatis'], [6, 'Ø6'], [8, 'Ø8'], [10, 'Ø10'], [12, 'Ø12']]),
    ]),
    { ...MUTU, params: [...MUTU.params, COVERS(d.cover ?? 40)] },
  ] };
  const design = (p) => designBeam({
    L: p.L, support: p.support, trib: p.trib, slabDL: p.slabT ? (GAMMA_C * p.slabT) / 1000 + 1.5 : 0, wDL: p.wDL, live: LIVE[p.fungsi] || 0, sw: p.sw,
    minB: p.minB, minH: p.minH, cover: +p.cover, fc: +p.fc, fy: +p.fy, ds: +p.ds || 0, dsList, minDia, minN,
  });
  function generate(p) {
    const B = new Builder(), des = design(p);
    if (des.failed) { const c = B.box(name, 'Beton', 'beton', [0, p.L], [0, des.h || p.minH], [-(des.b || p.minB) / 2, (des.b || p.minB) / 2]); c.fw = 0; return B.parts; }
    beamParts(B, des, { mk: code[0], label: name.replace('ICS-', '') });
    return B.parts;
  }
  const envelope = (p) => { const b = bounds(generate(p)); return { x: [b.min[0], b.max[0]], y: [b.min[1], b.max[1]], z: [b.min[2], b.max[2]] }; };
  return {
    id, layer, name, code, phase: 'F9', description, icon, schema, presets, generate, envelope, structural: true, design,
    info: (p) => [...beamInfo(design(p)), { label: 'Catatan', value: NOTE }],
  };
}
