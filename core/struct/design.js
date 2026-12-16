// Adaptive preliminary design (strength method, SNI 2847:2019). Inputs are spans and loads; outputs are section size and bar layout.
// shortcut: approximate moment coefficients and a strip method for slabs, no seismic or torsion check; replace with frame analysis for final design.
import { MAT, DIAS, bendDia, GAMMA_C, LIVE, SUPPORT, area, asFlexure, asMinBeam, asMinSlab, roundUp, roundDown, ld, lapCompression } from './code.js';

const N2 = 1e6; // kN.m -> N.mm
// A closed stirrup with 135 deg hooks needs Wc >= 3.42 r (two bends share the top edge) so the bends physically fit.
export const stirrupFits = (w, c, ds) => w - 2 * c - ds >= 3.42 * (bendDia(ds, 'stirrup') / 2 + ds / 2) + 2;
export const NEED_ENGINEER = 'Perlu insinyur: di luar batas otomatis';

// ---- bars ---------------------------------------------------------------------------------
// Choose n bars of one diameter for As (mm2) in width b: smallest diameter that fits one layer, else two layers.
export function pickBars(as, b, c, ds, { minN = 2, dias = DIAS } = {}) {
  let two = null;
  for (const db of dias) {
    const s = Math.max(25, db), cap = Math.floor((b - 2 * (c + ds) + s) / (db + s)), n = Math.max(minN, Math.ceil(as / area(db) - 1e-9));
    if (cap >= minN && n <= cap) return { n, dia: db, layers: 1, s };
    if (!two && cap >= minN && n <= 2 * cap) two = { n, dia: db, layers: 2, s };
  }
  return two;
}
const dEff = (h, c, ds, bars) => h - (c + ds + bars.dia / 2 + (bars.layers === 2 ? (bars.dia + bars.s) / 2 : 0));

// ---- beam ---------------------------------------------------------------------------------
// i: { L, support, trib (m), slabDL (kPa), wDL (kN/m), live (kPa), sw, minB, minH, cover, ds, polos, minDia, minN, soilKind }
export function designBeam(i) {
  const FC = i.fc || MAT.fc, FY = i.fy || MAT.fy, O = { fc: FC, fy: FY };
  const { L, support = 'sederhana', trib = 0, slabDL = 0, wDL = 0, live = 0, sw = 300, minB = 150, minH = 200, cover = 40, minDia = 10, minN = 2 } = i;
  const co = SUPPORT[support], warn = [], notes = [];
  const den = { sederhana: 16, satu: 18.5, dua: 21, kantilever: 8 }[support];
  let h = Math.max(roundUp(L / den, 50), minH), b = Math.max(minB, roundUp(h / 2, 50)), res = null;
  const polos = i.polos !== false, fyt = polos ? MAT.fyt : FY;
  const dsOpts = i.ds ? [i.ds] : (i.dsList || [8, 10, 12]);
  for (let it = 0; it < 80 && !res; it++) {
    const fit = dsOpts.filter((x) => stirrupFits(b, cover, x) && stirrupFits(h, cover, x));
    if (!fit.length) { if (!dsOpts.some((x) => stirrupFits(b, cover, x))) b += 50; else h += 50; continue; }
    const wu = 1.2 * (GAMMA_C * b * h / 1e6 + slabDL * trib + wDL) + 1.6 * live * trib; // kN/m
    const Lm = L / 1000, Mpos = co.pos * wu * Lm * Lm * N2, Mneg = co.neg * wu * Lm * Lm * N2;
    const dias = DIAS.filter((x) => x >= minDia);
    let ds = i.ds || 8, bars = { n: 2, dia: Math.max(16, minDia), layers: 1, s: 25 }, d = h - cover - ds - bars.dia / 2, ok = true, reason = '';
    // bottom (or top for cantilever) steel
    const Mmain = support === 'kantilever' ? Mneg : Mpos;
    for (let k = 0; k < 4; k++) {
      const f = asFlexure(Mmain, b, d, O), asReq = Math.max(f.as, asMinBeam(b, d, O));
      if (!f.ok) { ok = false; reason = 'lentur'; break; }
      const pk = pickBars(asReq, b, cover, ds, { minN, dias });
      if (!pk) { ok = false; reason = 'muat'; break; }
      bars = pk; d = dEff(h, cover, ds, bars);
    }
    if (ok) {
      const asMain = Math.max(asFlexure(Mmain, b, d, O).as, asMinBeam(b, d, O));
      if (asMain > area(bars.dia) * bars.n + 1e-6) { ok = false; reason = 'iter'; }
    }
    // support steel
    let top = null;
    if (ok) {
      const Mt = support === 'kantilever' ? Mpos : Mneg, f = asFlexure(Mt, b, d, O), asT = Math.max(f.as, asMinBeam(b, d, O));
      if (!f.ok) { ok = false; reason = 'lentur atas'; } else {
        top = pickBars(asT, b, cover, ds, { minN: 2, dias });
        if (!top) { ok = false; reason = 'muat atas'; }
      }
    }
    // shear
    let st = null;
    if (ok) {
      const Ln = Math.max(L - sw, L * 0.5) / 1000, Vu = Math.max(0, co.shear * wu * Ln / 2 - wu * d / 1000) * 1000 * (support === 'kantilever' ? 2 : 1);
      const Vc = 0.17 * Math.sqrt(FC) * b * d, VsReq = Vu / 0.75 - Vc;
      if (VsReq > 0.66 * Math.sqrt(FC) * b * d) { ok = false; reason = 'geser'; } else {
        for (const dsx of fit) {
          const Av = 2 * area(dsx), avs = Math.max(VsReq / (fyt * d), (0.062 * Math.sqrt(FC) * b) / fyt, (0.35 * b) / fyt);
          const smax = VsReq <= 0.33 * Math.sqrt(FC) * b * d ? Math.min(d / 2, 300) : Math.min(d / 4, 300);
          const sMid = Math.max(50, roundDown(Math.min(Av / avs, smax), 25));
          const dbMin = Math.min(bars.dia, top.dia);
          const sEnd = Math.max(50, roundDown(Math.min(sMid, d / 4, 8 * dbMin, 24 * dsx, 300) + 5, 25)); // +5 mm tolerance so d/4 = 72 gives 75
          st = { dia: dsx, sMid, sEnd, polos, zone: 2 * h, Vu, Vs: Math.max(VsReq, 0) };
          if (sEnd >= 75) break;
        }
        if (!st) { ok = false; reason = 'sengkang'; } else ds = st.dia;
        bars = pickBars(Math.max(asFlexure(Mmain, b, h - cover - ds - bars.dia / 2, O).as, asMinBeam(b, h - cover - ds - bars.dia / 2, O)), b, cover, ds, { minN, dias }) || bars;
        d = dEff(h, cover, ds, bars);
      }
    }
    if (ok) res = { b, h, d, bars, top, st, wu, Mpos, Mneg, support, cover, ds, L, sw };
    else if (!i.fixed) { if (reason === 'muat' || reason === 'muat atas' || reason === 'sengkang' || h >= b * 2.2) b += 50; else h += 50; }
    else { warn.push(`Penampang tetap tidak memenuhi (${reason})`); res = { b, h, d, bars, top, st, wu, Mpos, Mneg, support, cover, ds, L, sw, failed: true }; }
    if (!res && (h > 1500 || b > 800)) { warn.push(NEED_ENGINEER); res = { b, h, d, bars, top, st, wu, Mpos, Mneg, support, cover, ds, L, sw, failed: true }; }
  }
  if (!res || !res.st || !res.top) { warn.push(NEED_ENGINEER); return { failed: true, warn, notes, b, h }; }
  if (L > 8000 || (support === 'kantilever' && L > 2000)) warn.push(NEED_ENGINEER);
    const f = (res.h > 900);
  res.skin = f ? { dia: 10, s: Math.floor(Math.min(res.d / 6, 300) / 25) * 25 } : null;
  Object.assign(res, { warn, notes, polos, fyt, anchorOk: (sw - cover) >= Math.min(res.bars.dia * 8, 150) });
  return res;
}

// ---- column -------------------------------------------------------------------------------
// i: { H, floors, areaM2, qu (kN/m2 factored per floor), Pu (kN, overrides), minSide, cover, tieDia, ratioMax }
export function designColumn(i) {
  const FC = i.fc || MAT.fc, FY = i.fy || MAT.fy;
  let { minSide = 250 } = i;
  const { H, floors = 1, areaM2 = 9, qu = 10, cover = 40, tieDia = 10 } = i, warn = [];
  while (!stirrupFits(roundUp(Math.max(minSide, H / 10.2), 50), cover, tieDia) && minSide < 800) minSide += 50;
  let Pu = i.Pu || floors * areaM2 * qu, side = Math.max(minSide, roundUp(H / 10.2, 50)), res = null; // kl/r <= 34 (6.2.5: braced, M1/M2 = 0, k = 1), r = 0.3 h
  for (let it = 0; it < 40 && !res; it++) {
    const Pself = 1.2 * GAMMA_C * side * side * H / 1e9, P = (i.Pu ? Pu : Pu) + Pself, Ag = side * side;
    const AstReq = Math.max(0.01 * Ag, (P * 1000 / (0.8 * 0.65) - 0.85 * FC * Ag) / (FY - 0.85 * FC));
    let best = null;
    for (const db of DIAS.filter((x) => x >= 13)) for (const [nx, ny] of [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 5], [6, 6]]) {
      const n = 2 * nx + 2 * ny - 4, as = n * area(db), pitch = (side - 2 * (cover + tieDia) - db) / (nx - 1), pitchY = (side - 2 * (cover + tieDia) - db) / (ny - 1);
      if (as < AstReq || Math.min(pitch, pitchY) - db < Math.max(40, 1.5 * db)) continue;
      if (!best || as < best.as - 1e-6 || (Math.abs(as - best.as) < 1e-6 && n < best.n)) best = { db, nx, ny, n, as };
    }
    if (best && best.as / Ag <= 0.04) res = { side, b: side, h: side, Pu: P, Ast: best.as, AstReq, ...best, rho: best.as / Ag, cover, tieDia };
    else side += 50;
    if (!res && side > 800) { warn.push(NEED_ENGINEER); break; }
  }
  if (!res) return { failed: true, warn };
  const dbL = res.db, ds = tieDia, loLen = Math.max(res.side, H / 6, 450);
  res.sO = Math.max(50, roundDown(Math.min(8 * dbL, 24 * ds, res.side / 2, 150), 25));
  res.sMid = Math.max(50, roundDown(Math.min(16 * dbL, 48 * ds, res.side, 200), 25));
  res.loLen = loLen; res.lap = lapCompression(dbL, { fy: FY }); res.warn = warn; res.H = H;
  if (res.rho > 0.04 || floors > 10) res.warn.push(NEED_ENGINEER);
  return res;
}

// ---- slab ---------------------------------------------------------------------------------
// i: { lx, ly, support, live (kPa), finish (kPa), minT, roof, cover, mesh }
export function designSlab(i) {
  const FC = i.fc || MAT.fc, FY = i.fy || MAT.fy, O = { fc: FC, fy: FY };
  const { lx, ly, support = 'dua', live = 1.92, finish = 1.5, cover = 20, roof = false } = i, warn = [], co = SUPPORT[support];
  const short = Math.min(lx, ly), long = Math.max(lx, ly), beta = long / short, oneWay = beta > 2;
  const minT = Math.max(i.minT || 0, roof ? 100 : 120);
  const denom = { sederhana: 20, satu: 24, dua: 28 }[support === 'kantilever' ? 'sederhana' : support];
  let t = oneWay ? roundUp(short / denom, 10) : roundUp((long * (0.8 + FY / 1400)) / (36 + 9 * beta), 10);
  t = Math.max(t, minT, roundUp(2 * cover + 110, 10)); // room for the top-bar 90 deg hook between the two covers (up to D16)
  for (let it = 0; it < 60; it++) {
    const wu = 1.2 * (GAMMA_C * t / 1000 + finish) + 1.6 * live; // kN/m2
    const alpha = oneWay ? 1 : long ** 4 / (short ** 4 + long ** 4);
    const mk = (w, L, c) => c * w * (L / 1000) ** 2 * N2; // N.mm per m
    const Mx = { pos: mk(alpha * wu, short, co.pos), neg: mk(alpha * wu, short, co.neg) };
    const My = oneWay ? null : { pos: mk((1 - alpha) * wu, long, co.pos), neg: mk((1 - alpha) * wu, long, co.neg) };
    const smax = Math.min(3 * t, 450, 250), asMin = asMinSlab(1000, t); // 7.7.2.3 max min(3h, 450); 250 is office practice
    const pickSlab = (M, dTop) => {
      for (const db of [10, 13, 16]) {
        const d = dTop - db / 2, f = asFlexure(M, 1000, d, O);
        if (!f.ok) return null;
        const req = Math.max(f.as, asMin), sp = Math.min(smax, roundDown((1000 * area(db)) / req, 25));
        if (sp >= 100) return { dia: db, s: sp, asReq: req, asProv: (1000 * area(db)) / sp };
      }
      return null;
    };
    const dx = t - cover, X = pickSlab(Mx.pos, dx), Xn = pickSlab(Mx.neg, dx);
    const Y = My ? pickSlab(My.pos, dx - (X ? X.dia : 10)) : { dia: Math.max(10, X?.dia || 10), s: Math.min(smax, 250, roundDown((1000 * area(Math.max(10, X?.dia || 10))) / asMin, 25)), asReq: asMin, asProv: 0, dist: true };
    const Yn = My ? pickSlab(My.neg, dx - (X ? X.dia : 10)) : null;
    if (X && Xn && Y && (!My || Yn)) {
      const res = { t, wu, oneWay, beta, alpha, X, Xn, Y, Yn, Mx, My, cover, lx, ly, support, roof, warn };
      if (i.mesh) res.mesh = meshFor(Math.max(X.asReq, Y.asReq), warn, FY);
      if (short > 8000 || long > 8000) warn.push(NEED_ENGINEER);
      return res;
    }
    t += 10;
    if (t > 400) break;
  }
  warn.push(NEED_ENGINEER);
  return { failed: true, warn };
}

// Wiremesh M(d)-150 each way, fy 500: smallest that supplies As_req (mm2/m) after the fy ratio. null when none fits.
function meshFor(asReq, warn, FY) {
  for (const d of [6, 7, 8, 9, 10]) {
    const asProv = (1000 * area(d)) / 150;
    if ((asProv * MAT.fyMesh) / FY >= asReq) return { dia: d, s: 150, asProv, label: `M${d}-150` };
  }
  warn.push('Wiremesh M10-150 tidak cukup: pakai besi ulir atau naikkan tebal');
  return null;
}

// Wiremesh sheet count for a Lx x Ly slab, sheet 2100 x 5400 with two-cell laps (300 mm), best orientation.
export function meshSheets(Lx, Ly, lap = 300, sheet = [2100, 5400]) {
  const n = (a, b) => Math.ceil((a - lap) / (b - lap) - 1e-9);
  return Math.min(n(Lx, sheet[0]) * n(Ly, sheet[1]), n(Lx, sheet[1]) * n(Ly, sheet[0]));
}

// ---- cantilever slab --------------------------------------------------------------------------
// i: { Lc, W, edgeDead (kN/m), live, finish, minT, cover }
export function designCantilever(i) {
  const FC = i.fc || MAT.fc, FY = i.fy || MAT.fy, O = { fc: FC, fy: FY };
  const { Lc, live = LIVE.balkon, finish = 1.5, edgeDead = 1.0, cover = 20 } = i, warn = [];
  let t = Math.max(roundUp(Lc / 10, 10), i.minT || 0, 120, roundUp(2 * cover + 110, 10)); // room for the top-bar hook between the covers
  for (let it = 0; it < 60; it++) {
    const wu = 1.2 * (GAMMA_C * t / 1000 + finish) + 1.6 * live, Lm = Lc / 1000;
    const Mu = (wu * Lm * Lm / 2 + 1.2 * edgeDead * Lm) * N2;
    for (const db of [10, 13, 16]) {
      const d = t - cover - db / 2, f = asFlexure(Mu, 1000, d, O);
      if (!f.ok) break;
      const req = Math.max(f.as, asMinSlab(1000, t)), sp = Math.min(Math.min(3 * t, 450, 250), roundDown((1000 * area(db)) / req, 25));
      if (sp >= 100) {
        const La = Math.max(ld(db, { ...O, top: true }), Lc);
        const dist = 10, sd = Math.min(250, roundDown((1000 * area(dist)) / asMinSlab(1000, t), 25));
        if (Lc > 2000) warn.push(NEED_ENGINEER);
        return { t, wu, Mu, main: { dia: db, s: sp, asReq: req }, dist: { dia: dist, s: sd }, La, cover, Lc, warn };
      }
    }
    t += 10;
    if (t > 350) break;
  }
  return { failed: true, warn: [NEED_ENGINEER] };
}
