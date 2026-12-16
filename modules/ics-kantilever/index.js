import { Builder, bounds } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';
import { designCantilever, designBeam } from '../../core/struct/design.js';
import { LIVE, GAMMA_C, roundUp } from '../../core/struct/code.js';
import { cantileverParts, beamParts, beamInfo, MUTU, COVERS, LIVES, NOTE } from '../_lib/struct.js';

const schema = { groups: [
  group('geo', 'Ukuran', [num('Lc', 'Panjang kantilever', 1200, 500, 2500, 100), num('W', 'Lebar sepanjang tumpuan', 3000, 1000, 8000, 100), num('sw', 'Lebar tumpuan balok', 300, 150, 600, 50)]),
  group('load', 'Beban', [sel('fungsi', 'Fungsi', 'balkon', LIVES), num('finish', 'Beban mati tambahan', 1.5, 0, 5, 0.1, 'kN/m²'), num('edgeDead', 'Beban tepi (railing/dinding)', 1, 0, 10, 0.5, 'kN/m'), num('minT', 'Tebal minimum (0 = otomatis)', 0, 0, 350, 10)]),
  group('beam', 'Balok tumpu', [bool('balok', 'Sertakan balok tumpu di pangkal', true)]),
  { ...MUTU, params: [...MUTU.params, COVERS(20)] },
] };

function plan(p) {
  const des = designCantilever({ Lc: p.Lc, edgeDead: p.edgeDead, live: LIVE[p.fungsi], finish: p.finish, minT: p.minT, cover: +p.cover, fc: +p.fc, fy: +p.fy });
  if (des.failed) return { des };
  const beam = p.balok ? designBeam({ L: p.W, support: 'sederhana', trib: p.Lc / 1000, slabDL: (GAMMA_C * des.t) / 1000 + p.finish, wDL: p.edgeDead, live: LIVE[p.fungsi], sw: p.sw, minB: 200, minH: des.t + 150, cover: 40, fc: +p.fc, fy: +p.fy }) : null;
  return { des, beam };
}
function generate(p) {
  const B = new Builder(), { des, beam } = plan(p);
  if (des.failed) { const c = B.box('Dak kantilever', 'Beton', 'beton', [0, p.Lc], [0, 120], [0, p.W]); c.fw = 0; return B.parts; }
  const Li = Math.max(roundUp(des.La + des.cover, 50), 600);
  cantileverParts(B, des, { W: p.W, Li });
  if (beam && !beam.failed) {
    const T = ([x, y, z]) => [z, y + (des.t - beam.h), x - p.sw / 2];
    if (beam.h > des.t) { const s = B.box('Balok tumpu', 'Beton', 'beton', [-beam.b / 2, beam.b / 2], [des.t - beam.h, 0], [-p.sw / 2, p.W + p.sw / 2]); s.fw = (2 * (beam.h - des.t) + beam.b) * (p.W + p.sw); }
    beamParts(B, beam, { T, mk: 'B', concrete: false });
  }
  return B.parts;
}
const envelope = (p) => { const b = bounds(generate(p)); return { x: [b.min[0], b.max[0]], y: [b.min[1], b.max[1]], z: [b.min[2], b.max[2]] }; };

export default {
  id: 'ics-kantilever', layer: 'S-CANT', name: 'ICS-Kantilever', code: 'KTL', phase: 'F9', description: 'Dak kantilever (balkon/kanopi beton): tebal, besi atas, jangkar ke dalam, dan balok tumpu.',
  icon: '<path d="M3 8h12v4H3zM15 8v10M3 12l4 4M8 12l4 4"/>',
  schema, presets: [
    { name: 'Balkon 1,2 m', params: {} },
    { name: 'Kanopi 1,5 m', params: { Lc: 1500, fungsi: 'atap', finish: 1, W: 4000 } },
    { name: 'Balkon 2 m', params: { Lc: 2000, W: 4000 } },
    { name: 'Teritisan 0,8 m tanpa balok', params: { Lc: 800, W: 2000, balok: false, fungsi: 'atap', finish: 0.5 } },
  ],
  generate, envelope, structural: true, plan,
  info(p) {
    const { des, beam } = plan(p);
    if (des.failed) return [{ label: 'Status', value: 'Perlu insinyur: kantilever otomatis tidak cukup', ok: false }];
    const out = [{ label: 'Tebal pangkal', value: `${des.t} mm` }, { label: 'Besi atas', value: `D${des.main.dia}-${des.main.s}, jangkar ke dalam ${Math.round(des.La)} mm` }, { label: 'Tulangan bagi', value: `D${des.dist.dia}-${des.dist.s}` }, { label: 'Momen terfaktor', value: `${(des.Mu / 1e6).toFixed(1)} kNm/m` }];
    for (const w of des.warn) out.push({ label: 'Peringatan', value: w, ok: false });
    return [...out, ...(beam ? beamInfo(beam).map((i) => ({ ...i, label: `Balok: ${i.label}` })) : []), { label: 'Catatan', value: NOTE }];
  },
};
