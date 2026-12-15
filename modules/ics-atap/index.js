import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('bld', 'Bangunan', [
    sel('type', 'Bentuk atap', 'pelana', [['pelana', 'Pelana'], ['limas', 'Limas (perisai)']]),
    num('L', 'Panjang bangunan', 9000, 3000, 20000, 500), num('B', 'Lebar bangunan', 6000, 3000, 12000, 500), num('wallH', 'Tinggi dinding', 3000, 2400, 4000, 100), bool('walls', 'Tampilkan dinding', true)]),
  group('roof', 'Atap', [num('pitch', 'Kemiringan', 30, 15, 45, 1, '°'), num('over', 'Overstek', 600, 0, 1200, 50), bool('cover', 'Penutup atap', true)]),
  group('frm', 'Rangka', [
    sel('mat', 'Bahan rangka', 'kayu', [['kayu', 'Kayu'], ['baja', 'Baja ringan']]),
    num('ts', 'Jarak kuda-kuda', 1500, 600, 2500, 100), num('us', 'Jarak usuk', 600, 400, 900, 50), num('rs', 'Jarak reng', 300, 200, 450, 10)]),
] };
const RB = 150, CH = 100, CT = 50, UW = 40, UH = 60, RW = 30, RH = 30, COV = 12;

function geo(p) {
  const hip = p.type === 'limas', L = hip ? Math.max(p.L, p.B) : p.L, B = p.B, th = (p.pitch * Math.PI) / 180;
  const t = Math.tan(th), c = Math.cos(th), s = Math.sin(th), o = p.over;
  const yw = p.wallH + RB + CH, ze = B / 2 + o, ridge = yw + (B / 2) * t;
  const hgt = (x, z) => yw + t * (hip ? Math.min(B / 2 - Math.abs(z), L / 2 - Math.abs(x)) : B / 2 - Math.abs(z));
  return { hip, L, B, th, t, c, s, o, yw, ze, ridge, hgt, xr: hip ? L / 2 : L / 2 + o, rl: (L - B) / 2 };
}
const mats = (p) => (p.mat === 'baja' ? { chord: 'bajaringan', usuk: 'bajaringan', reng: 'bajaringan' } : { chord: 'rangka', usuk: 'usuk', reng: 'reng' });

export default {
  id: 'ics-atap', layer: 'A-ROOF', name: 'ICS-Atap', code: 'ATP', phase: 'F4', description: 'Rangka atap pelana/limas: kuda-kuda, usuk, reng, penutup.',
  icon: '<path d="M2 12l10-8 10 8M5 10v10h14V10M12 4v6M8 12l4 3 4-3"/>',
  schema,
  presets: [
    { name: 'Pelana 9 x 6 m', params: {} },
    { name: 'Limas 8 x 8 m', params: { type: 'limas', L: 8000, B: 8000, pitch: 35 } },
    { name: 'Limas persegi panjang', params: { type: 'limas', L: 12000, B: 7000, over: 800 } },
    { name: 'Pelana baja ringan', params: { mat: 'baja', pitch: 25, ts: 1200, us: 800, over: 400 } },
  ],
  generate(p) {
    const b = new Builder(), g = geo(p), M = mats(p), { L, B, t, c, s, o, hip, yw, ze, ridge, hgt, rl, xr } = g, Y0 = p.wallH;
    const nrm = (x, z) => (hip && Math.abs(x) > rl + Math.abs(z) ? [Math.sign(x) * s, c, 0] : [0, c, Math.sign(z) * s]);
    if (p.walls) {
      for (const sx of [-1, 1]) b.box('Dinding', 'Dinding', 'dinding', sx < 0 ? [-L / 2, -L / 2 + 150] : [L / 2 - 150, L / 2], [0, Y0], [-B / 2, B / 2]);
      for (const sz of [-1, 1]) b.box('Dinding', 'Dinding', 'dinding', [-L / 2 + 150, L / 2 - 150], [0, Y0], sz < 0 ? [-B / 2, -B / 2 + 150] : [B / 2 - 150, B / 2]);
    }
    for (const sz of [-1, 1]) b.box('Ring balok', 'Ring balok', 'rangka', [-L / 2, L / 2], [Y0, Y0 + RB], sz < 0 ? [-B / 2, -B / 2 + 100] : [B / 2 - 100, B / 2]);
    for (const sx of [-1, 1]) b.box('Ring balok', 'Ring balok', 'rangka', sx < 0 ? [-L / 2, -L / 2 + 100] : [L / 2 - 100, L / 2], [Y0, Y0 + RB], [-B / 2 + 100, B / 2 - 100]);

    // trusses (kuda-kuda) across the building width
    const tl = hip ? rl : L / 2, nT = Math.max(1, Math.ceil((2 * tl) / p.ts) + (tl > 0 ? 1 : 0)), yb = Y0 + RB;
    for (let i = 0; i < nT; i++) {
      const x = nT === 1 ? 0 : -tl + (i * 2 * tl) / (nT - 1);
      b.box('Tie beam', 'Kuda-kuda', M.chord, [x - CT / 2, x + CT / 2], [yb, yb + CH], [-B / 2, B / 2]);
      b.box('Tiang tengah', 'Kuda-kuda', M.chord, [x - CT / 2, x + CT / 2], [yb + CH, ridge - CH / 2], [-40, 40]);
      for (const sz of [-1, 1]) {
        b.member('Kaki kuda-kuda', 'Kuda-kuda', M.chord, [x, yw - t * o, sz * ze], [x, ridge, 0], CT, CH);
        b.member('Diagonal', 'Kuda-kuda', M.chord, [x, yb + CH, 0], [x, yw + (B / 4) * t, (sz * B) / 4], CT, 80);
      }
    }
    if (hip) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.member('Jurai', 'Kuda-kuda', M.chord, [sx * (L / 2 + o), yw - t * o, sz * ze], [sx * rl, ridge, 0], CT, 150);
    if (!hip || rl > 100) b.box('Balok nok', 'Kuda-kuda', M.chord, hip ? [-rl, rl] : [-xr, xr], [ridge + CH / 2, ridge + CH / 2 + 80], [-30, 30]);

    // usuk (rafters) on all planes
    const dU = CT + UH / 2, scale = (v, d) => v.map((q) => q * d), add = (a, v) => a.map((q, i) => q + v[i]);
    const rafter = (x, z, e) => {
      if (Math.hypot(x - e[0], z - e[1]) < 5) return; // corner rafter degenerates to zero length with no overhang
      const nn = scale(nrm(x, z), dU);
      b.member('Usuk', 'Usuk', M.usuk, add([x, hgt(x, z), z], nn), add([e[0], hgt(e[0], e[1]), e[1]], nn), UW, UH);
    };
    const nU = Math.ceil((2 * xr) / p.us) + 1;
    for (let k = 0; k < nU; k++) {
      const x = -xr + (k * 2 * xr) / (nU - 1), zt = hip ? Math.max(0, Math.abs(x) - rl) : 0;
      for (const sz of [-1, 1]) rafter(x, sz * ze, [x, sz * zt]);
    }
    if (hip) {
      const nE = Math.ceil(B / p.us) + 1;
      for (let k = 1; k < nE - 1; k++) {
        const z = -B / 2 + (k * B) / (nE - 1);
        for (const sx of [-1, 1]) rafter(sx * (L / 2 + o), z, [sx * (rl + Math.abs(z)), z]);
      }
    }

    // reng (battens) and covering bands, measured along the slope from the eave
    const slope = ze / c, dR = CT + UH + RH / 2, dC = CT + UH + RH + COV / 2, bands = Math.max(1, Math.ceil(slope / p.rs));
    const xe = L / 2 + o, halfZ = (z) => (hip ? Math.min(xe, rl + z) : xe);
    for (let j = 0; j < bands; j++) {
      const sa = j * p.rs, sb = Math.min(sa + p.rs, slope), sm = (sa + sb) / 2;
      const za = ze - sa * c, zm = ze - sm * c;
      for (const sz of [-1, 1]) {
        if (za >= 0) b.box('Reng', 'Reng', M.reng, [-halfZ(za), halfZ(za)], [hgt(0, za) + dR * c - RH / 2, hgt(0, za) + dR * c + RH / 2], sz < 0 ? [-za - RW / 2 - dR * s, -za + RW / 2 - dR * s] : [za - RW / 2 + dR * s, za + RW / 2 + dR * s]);
        if (p.cover && zm >= 0) b.rot('Penutup', 'Penutup', 'genteng', 2 * halfZ(zm), COV, sb - sa, [0, hgt(0, zm) + dC * c, sz * (zm + dC * s)], [sz * p.pitch, 0, 0]);
      }
      if (!hip) continue;
      const xa = xe - sa * c, xm = xe - sm * c;
      for (const sx of [-1, 1]) {
        if (xa > rl) b.box('Reng', 'Reng', M.reng, sx < 0 ? [-xa - RW / 2 - dR * s, -xa + RW / 2 - dR * s] : [xa - RW / 2 + dR * s, xa + RW / 2 + dR * s], [hgt(xa, 0) + dR * c - RH / 2, hgt(xa, 0) + dR * c + RH / 2], [-(xa - rl), xa - rl]);
        if (p.cover && xm > rl) b.rot('Penutup', 'Penutup', 'genteng', sb - sa, COV, 2 * (xm - rl), [sx * (xm + dC * s), hgt(xm, 0) + dC * c, 0], [0, 0, -sx * p.pitch]);
      }
    }
    return b.parts;
  },
  envelope(p) {
    const g = geo(p), m = 300;
    return { x: [-(g.L / 2 + p.over + m), g.L / 2 + p.over + m], y: [0, g.ridge + 400], z: [-(g.ze + m), g.ze + m] };
  },
  info(p) {
    const g = geo(p);
    return [{ label: 'Tinggi nok dari dinding', value: `${Math.round(g.ridge - p.wallH)} mm` }, { label: 'Panjang kaki kuda-kuda', value: `${Math.round(g.ze / g.c)} mm` }];
  },
};
