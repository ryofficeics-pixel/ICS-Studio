// Shared builders that turn a design (core/struct/design.js) into parts: concrete boxes + bent rebar.
// Local frames: beam x along span, y up, z across; column y up; slab x, z plan, y up. T maps a local point to world.
import { bar, stirrupPts, crossTiePts, plane } from '../../core/struct/rebar.js';
import { hookExt, bendDia, ldh, lapCompression, MAT } from '../../core/struct/code.js';
import { meshSheets } from '../../core/struct/design.js';
import { sel, num, bool, group } from '../../core/schema/params.js';

export const I = (p) => p;
const ext = (a, b) => [Math.min(a, b), Math.max(a, b)];
const lin = (n, a, b) => (n === 1 ? [(a + b) / 2] : Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)));
const tb = (db) => (bendDia(db) / 2 + db / 2); // bend tangent length for a 90 deg main-bar bend
export const kind = (parts, g) => parts.filter((p) => p.group === g);

// shared parameter groups
export const MUTU = group('mutu', 'Mutu bahan', [
  sel('fc', "Mutu beton fc' (MPa)", 25, [[20, '20 (K-250)'], [25, '25 (K-300)'], [30, '30 (K-350)'], [35, '35 (K-400)']]),
  sel('fy', 'Mutu baja ulir fy (MPa)', 420, [[420, '420 (BjTS 420B)'], [500, '500 (BjTS 500B)']]),
], false);
export const COVERS = (def) => sel('cover', 'Selimut beton (mm)', def, [[20, '20 (dak dalam ruangan)'], [25, '25'], [30, '30'], [40, '40 (balok/kolom dalam ruangan)'], [50, '50 (luar ruangan)'], [75, '75 (menyentuh tanah)']]);
export const LIVES = [['hunian', 'Hunian 1,92 kPa'], ['kantor', 'Kantor 2,4 kPa'], ['publik', 'Toko/publik 4,79 kPa'], ['atap', 'Atap datar 0,96 kPa'], ['balkon', 'Balkon 2,88 kPa']];
export const NOTE = 'Estimasi awal menurut SNI 2847:2019 dan SNI 1727:2020; bukan pengganti hitungan struktur oleh insinyur.';

const fmtBars = (s) => (s ? `${s.n}D${s.dia}${s.layers === 2 ? ' (2 lapis)' : ''}` : '-');
export const stirrupLabel = (st) => `${st.polos && st.dia <= 12 ? 'Ø' : 'D'}${st.dia}-${st.sEnd}/${st.sMid}`;

// ---- beam -----------------------------------------------------------------------------------
// Returns { concrete part or null }. opts: { T, mk, label, concrete }
export function beamParts(B, des, { T = I, mk = 'B', label = 'Balok', concrete = true } = {}) {
  const { b, h, cover: c, ds, sw, L } = des, Lt = L + sw, canti = des.support === 'kantilever';
  const add = (name, g, pts, dia, k, type, tag) => B.bar(`${mk}${tag} ${name} D${dia}`, g, bar(pts.map(T), dia, { kind: k, mark: `${mk}${tag}`, type }));
  let conc = null;
  if (concrete) {
    const lo = T([0, 0, -b / 2]), hi = T([Lt, h, b / 2]);
    conc = B.box(label, 'Beton', 'beton', ext(lo[0], hi[0]), ext(lo[1], hi[1]), ext(lo[2], hi[2]));
    conc.fw = 2 * h * Lt + b * Lt;
  }
  const yLim = h - c - ds;
  const layout = (s, top) => {
    const n = s.n, per = Math.ceil(n / s.layers), w = b - 2 * (c + ds) - s.dia, out = [];
    for (let k = 0; k < s.layers; k++) {
      const cnt = Math.min(per, n - k * per), v0 = c + ds + s.dia / 2 + k * (s.dia + s.s), v = top ? h - v0 : v0;
      for (const u of lin(cnt, -w / 2, w / 2)) out.push({ u: cnt === 1 ? 0 : u, v, layer: k });
    }
    return out;
  };
  const botSet = canti ? { ...des.top } : des.bars, topSet = canti ? des.bars : des.top;
  // bottom bars: straight with 90 deg hooks up at both ends
  for (const p of layout(botSet, false)) {
    const t = tb(botSet.dia), leg = Math.max(t + botSet.dia, Math.min(t + hookExt(botSet.dia, 90), yLim - p.v));
    add('tul. bawah', 'Tulangan pokok', [[c, p.v + leg, p.u], [c, p.v, p.u], [Lt - c, p.v, p.u], [Lt - c, p.v + leg, p.u]], botSet.dia, 'main', 'U', '1');
  }
  // top bars: two corner bars run full length; extra bars are cut off past the inflection point
  const tp = layout(topSet, true), corners = tp.filter((p) => p.layer === 0).sort((a, b2) => a.u - b2.u), full = canti ? tp : [corners[0], corners[corners.length - 1]].filter(Boolean);
  const fullSet = new Set(full);
  for (const p of full) {
    const t = tb(topSet.dia), leg = Math.max(t + topSet.dia, Math.min(t + hookExt(topSet.dia, 90), p.v - c - ds));
    add('tul. atas menerus', 'Tulangan pokok', [[c, p.v - leg, p.u], [c, p.v, p.u], [Lt - c, p.v, p.u], [Lt - c, p.v - leg, p.u]], topSet.dia, 'main', 'U', '2');
  }
  for (const p of tp.filter((q) => !fullSet.has(q))) {
    const cut = Math.max(0.25 * L, 0.2 * L + Math.max(des.d, 12 * topSet.dia)), t = tb(topSet.dia), leg = Math.max(t + topSet.dia, Math.min(t + hookExt(topSet.dia, 90), p.v - c - ds));
    add('tul. atas tumpuan', 'Tulangan pokok', [[c, p.v - leg, p.u], [c, p.v, p.u], [Math.min(sw + cut, Lt / 2), p.v, p.u]], topSet.dia, 'main', 'L', '3');
    add('tul. atas tumpuan', 'Tulangan pokok', [[Lt - c, p.v - leg, p.u], [Lt - c, p.v, p.u], [Math.max(Lt - sw - cut, Lt / 2), p.v, p.u]], topSet.dia, 'main', 'L', '3');
  }
  if (des.skin) {
    for (let y = h / 2; y > c + ds + 60; y -= des.skin.s) for (const u of [-1, 1]) add('tul. pinggang', 'Tulangan pokok', [[c, y, u * (b / 2 - c - ds - 5)], [Lt - c, y, u * (b / 2 - c - ds - 5)]], des.skin.dia, 'main', 'lurus', '4');
  }
  // stirrups: dense near the supports (zone 2h from the face), wider at mid-span; hooks alternate sides
  const st = des.st, xs = [];
  for (let x = sw + 50; x <= sw + st.zone && x < Lt / 2; x += st.sEnd) xs.push(x);
  for (let x = (xs[xs.length - 1] ?? sw) + st.sMid; x < Lt / 2 - 20; x += st.sMid) xs.push(x);
  const all = [...new Set([...xs, ...xs.map((x) => Lt - x)].map((x) => Math.round(x * 10) / 10))].sort((a, b2) => a - b2).filter((x, i, a) => i === 0 || x - a[i - 1] >= 40);
  const Wc = b - 2 * c - ds, Hc = h - 2 * c - ds;
  all.forEach((x, i) => {
    const flip = i % 2 ? -1 : 1, pts = stirrupPts(Wc, Hc, ds).map(([u, v]) => [x, v + h / 2, flip * u]);
    add('begel', 'Begel', pts, ds, 'stirrup', 'begel 135°', 'S');
  });
  des.stirrupCount = all.length; des.Lt = Lt;
  return conc;
}

// ---- column ---------------------------------------------------------------------------------
export function columnParts(B, des, { T = I, mk = 'K', label = 'Kolom' } = {}) {
  const { side, H, cover: c, tieDia: ds, db, nx, ny, lap } = des, w = side - 2 * (c + ds) - db;
  const lo = T([-side / 2, 0, -side / 2]), hi = T([side / 2, H, side / 2]);
  const conc = B.box(label, 'Beton', 'beton', ext(lo[0], hi[0]), ext(lo[1], hi[1]), ext(lo[2], hi[2]));
  conc.fw = 4 * side * H;
  const xs = lin(nx, -w / 2, w / 2), zs = lin(ny, -w / 2, w / 2), off = db + 5, y1 = Math.max(H - 6 * off, H * 0.6);
  const pos = [];
  xs.forEach((x, i) => zs.forEach((z, j) => { if (i === 0 || i === nx - 1 || j === 0 || j === ny - 1) pos.push({ x, z, ex: i === 0 || i === nx - 1, ez: j === 0 || j === ny - 1, i, j }); }));
  for (const p of pos) {
    const x2 = p.ex ? p.x - Math.sign(p.x) * off : p.x, z2 = p.ez ? p.z - Math.sign(p.z) * off : p.z;
    B.bar(`${mk}1 tul. pokok D${db}`, 'Tulangan pokok', bar([[p.x, 0, p.z], [p.x, y1, p.z], [x2, y1 + 6 * off, z2], [x2, H + lap, z2]].map(T), db, { kind: 'main', mark: `${mk}1`, type: 'L offset 1:6' }));
  }
  // ties: close in the end zones, wider between; first tie 50 mm above the base
  const lo2 = des.loLen, ys = [];
  for (let y = 50; y <= lo2; y += des.sO) ys.push(y);
  const top = []; for (let y = H - 50; y >= H - lo2; y -= des.sO) top.push(y);
  for (let y = (ys[ys.length - 1] ?? 50) + des.sMid; y < Math.min(...top) - 1; y += des.sMid) ys.push(y);
  const all = [...new Set([...ys, ...top].map((y) => Math.round(y * 10) / 10))].sort((a, b) => a - b).filter((y, i, a) => i === 0 || y - a[i - 1] >= 40);
  const Wc = side - 2 * c - ds, rot = (k, [u, v]) => [[u, v], [v, -u], [-u, -v], [-v, u]][k % 4];
  all.forEach((y, n) => B.bar(`${mk}2 sengkang D${ds}`, 'Begel', bar(stirrupPts(Wc, Wc, ds).map((q) => { const [u, v] = rot(n, q); return T([u, y, v]); }), ds, { kind: 'stirrup', mark: `${mk}2`, type: 'sengkang 135°' })));
  // cross-ties for bars that would otherwise lie more than 150 mm clear from a supported bar (25.7.2.3)
  const needs = (n, pitch) => { const f = Array(n).fill(false); f[0] = f[n - 1] = true; for (let k = 1; k < n - 1; k++) f[k] = !f[k - 1] ? true : pitch - db > 150; return f; };
  const fx = needs(nx, w / Math.max(1, nx - 1)), fz = needs(ny, w / Math.max(1, ny - 1));
  const ct = [];
  fx.forEach((f, i) => { if (f && i > 0 && i < nx - 1) ct.push({ axis: 'z', at: xs[i] }); });
  fz.forEach((f, j) => { if (f && j > 0 && j < ny - 1) ct.push({ axis: 'x', at: zs[j] }); });
  if (ct.length) for (const y of all.filter((_, n) => n % 2 === 0)) for (const q of ct) {
    const pts2 = crossTiePts(Wc - 2 * (ds / 2) * 0, q.at, ds);
    const m = q.axis === 'x' ? (([u, v]) => T([u, y, v])) : (([u, v]) => T([v, y, -u]));
    B.bar(`${mk}3 pengikat silang D${ds}`, 'Begel', bar(pts2.map(m), ds, { kind: 'stirrup', mark: `${mk}3`, type: 'pengikat 135°' }));
  }
  des.tieCount = all.length;
  return conc;
}

// ---- slab -----------------------------------------------------------------------------------
export function slabParts(B, des, { mk = 'P', label = 'Dak', T = I } = {}) {
  const { t, cover: c, lx, ly } = des, shortX = lx <= ly;
  const lo = T([0, 0, 0]), hi = T([lx, t, ly]);
  const conc = B.box(label, 'Beton', 'beton', ext(lo[0], hi[0]), ext(lo[1], hi[1]), ext(lo[2], hi[2]));
  conc.fw = lx * ly + 2 * (lx + ly) * t;
  const run = { x: shortX ? des.X : des.Y, z: shortX ? des.Y : des.X }, runNeg = { x: shortX ? des.Xn : des.Yn, z: shortX ? des.Yn : des.Xn };
  const span = { x: lx, z: ly }, per = { x: ly, z: lx };
  const spaced = (len, db, s) => { const n = Math.ceil((len - 2 * c - db) / s) + 1; return lin(n, c + db / 2, len - c - db / 2); };
  const mesh = des.mesh && !des.meshFail ? des.mesh : null;
  const lay = mesh ? [mesh.dia, mesh.dia] : [run.x.dia, run.z.dia];
  const yB = { x: c + lay[0] / 2, z: c + lay[0] + lay[1] / 2 }, put = (ax, vals, y, pts) => vals.forEach((q) => B.bar(...pts(q, y)));
  const mat = mesh ? 'wiremesh' : 'tulangan';
  for (const ax of ['x', 'z']) {
    const s = run[ax], dia = mesh ? mesh.dia : s.dia, sp = mesh ? mesh.s : s.s, y = yB[ax], tag = mesh ? 'WM' : ax === 'x' ? '1' : '2';
    for (const q of spaced(per[ax], dia, sp)) {
      const pts = ax === 'x' ? [[c, y, q], [lx - c, y, q]] : [[q, y, c], [q, y, ly - c]];
      const bb = B.bar(`${mk}${tag} ${mesh ? mesh.label + ' ' : ''}tul. bawah arah ${ax} D${dia}`, 'Tulangan bawah', bar(pts.map(T), dia, { kind: 'main', mark: `${mk}${tag}`, type: 'lurus' }), { material: mat, mesh: !!mesh });
      void bb;
    }
  }
  // top bars over the supports: 0.3 span each side, 90 deg hook down into the support
  for (const ax of ['x', 'z']) {
    const s = runNeg[ax];
    if (!s) continue;
    const dia = s.dia, y = t - c - dia / 2 - (ax === 'z' ? run[ax].dia * 0 : 0), r = tb(dia), leg = Math.max(r + dia, Math.min(r + hookExt(dia, 90), y - c - dia / 2)), L = 0.3 * span[ax];
    for (const q of spaced(per[ax], dia, s.s)) for (const end of [0, 1]) {
      const a = end ? span[ax] - c : c, bnd = end ? span[ax] - L : L;
      const pts = ax === 'x' ? [[a, y - leg, q], [a, y, q], [bnd, y, q]] : [[q, y - leg, a], [q, y, a], [q, y, bnd]];
      B.bar(`${mk}3 tul. atas tumpuan arah ${ax} D${dia}`, 'Tulangan atas', bar(pts.map(T), dia, { kind: 'main', mark: `${mk}3`, type: 'L' }));
    }
  }
  if (mesh) conc.mesh = { label: mesh.label, sheets: meshSheets(lx - 2 * c, ly - 2 * c) };
  return conc;
}

// ---- cantilever slab (+ optional edge beam handled by the module) ------------------------------
export function cantileverParts(B, des, { W, Li, mk = 'C', label = 'Dak kantilever' }) {
  const { t, cover: c, Lc } = des, main = des.main, dist = des.dist;
  const conc = B.box(label, 'Beton', 'beton', [-Li, Lc], [0, t], [0, W]);
  conc.fw = (Li + Lc) * W + 2 * (Li + Lc) * t + W * t;
  const sp = (len, db, s) => { const n = Math.ceil((len - 2 * c - db) / s) + 1; return lin(n, c + db / 2, len - c - db / 2); };
  const yTop = t - c - main.dia / 2, r = tb(main.dia), leg = Math.max(r + main.dia, Math.min(r + hookExt(main.dia, 90), yTop - c - main.dia / 2));
  for (const z of sp(W, main.dia, main.s)) B.bar(`${mk}1 tul. atas kantilever D${main.dia}`, 'Tulangan atas', bar([[Lc - c, yTop - leg, z], [Lc - c, yTop, z], [-Li + c, yTop, z], [-Li + c, yTop - leg, z]], main.dia, { kind: 'main', mark: `${mk}1`, type: 'U' }));
  const yD = yTop - main.dia / 2 - dist.dia / 2;
  for (const x of sp(Li + Lc, dist.dia, dist.s).map((v) => v - Li)) B.bar(`${mk}2 tul. bagi atas D${dist.dia}`, 'Tulangan atas', bar([[x, yD, c], [x, yD, W - c]], dist.dia, { kind: 'main', mark: `${mk}2`, type: 'lurus' }));
  const yB = c + dist.dia / 2;
  for (const z of sp(W, dist.dia, 250)) B.bar(`${mk}3 tul. bawah D${dist.dia}`, 'Tulangan bawah', bar([[-Li + c, yB, z], [Lc - c, yB, z]], dist.dia, { kind: 'main', mark: `${mk}3`, type: 'lurus' }));
  for (const x of sp(Li + Lc, dist.dia, 250).map((v) => v - Li)) B.bar(`${mk}4 tul. bawah bagi D${dist.dia}`, 'Tulangan bawah', bar([[x, yB + dist.dia, c], [x, yB + dist.dia, W - c]], dist.dia, { kind: 'main', mark: `${mk}4`, type: 'lurus' }));
  return conc;
}

// ---- info lines -------------------------------------------------------------------------------
export function beamInfo(des) {
  if (des.failed) return [{ label: 'Status', value: 'Perlu insinyur: penampang otomatis tidak cukup', ok: false }];
  const out = [{ label: 'Penampang', value: `${des.b} × ${des.h} mm` }, { label: 'Tulangan utama', value: `${des.support === 'kantilever' ? 'atas' : 'bawah'} ${fmtBars(des.support === 'kantilever' ? des.bars : des.bars)}; ${des.support === 'kantilever' ? 'bawah' : 'atas tumpuan'} ${fmtBars(des.top)}` }, { label: 'Begel', value: `${stirrupLabel(des.st)} mm (tumpuan/lapangan)` }, { label: 'Beban terfaktor', value: `${des.wu.toFixed(1)} kN/m` }];
  for (const w of des.warn || []) out.push({ label: 'Peringatan', value: w, ok: false });
  if ((des.sw - des.cover) < 0.7 * ldh(des.bars.dia, { fy: MAT.fy })) out.push({ label: 'Jangkar', value: 'Panjang jangkar kait ke tumpuan kurang: perbesar tumpuan', ok: false });
  return out;
}
