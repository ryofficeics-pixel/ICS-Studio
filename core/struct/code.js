// Structural constants and closed-form checks. Pure functions, mm / N / MPa unless noted.
// Basis: SNI 2847:2019 (concrete), SNI 1727:2020 (loads). Preliminary estimate only, not a substitute for an engineer's calculation.
// Every constant carries its clause; an engineer must verify this table before production use.

export const MAT = { fc: 25, fy: 420, fyt: 280, fyMesh: 500 }; // fc' MPa; fy ulir; fyt polos (BjTP 280); wiremesh U-50
export const DIAS = [10, 13, 16, 19, 22, 25]; // D ulir available for main bars
export const GAMMA_C = 24; // kN/m3 reinforced concrete (SNI 1727 Table 3.1-1)

// Live loads, kPa (SNI 1727:2020 Table 4.3-1)
export const LIVE = { hunian: 1.92, kantor: 2.4, publik: 4.79, atap: 0.96, balkon: 2.88 };

export const area = (d) => (Math.PI * d * d) / 4; // mm2
export const kgPerM = (d) => 0.00617 * d * d; // kg/m, steel 7850 kg/m3

// Cover, mm (SNI 2847 Table 20.5.1.3.1): beams/columns 40, slabs interior 20, cast against soil 75
export const COVER = { balok: 40, kolom: 40, dak: 20, tanah: 75 };

// Standard hooks (25.3.1): 90 deg ext 12db; 135 deg stirrup/tie ext max(6db,75); 180 deg ext max(4db,65)
export const hookExt = (db, deg) => (deg === 90 ? 12 * db : deg === 135 ? Math.max(6 * db, 75) : Math.max(4 * db, 65));
// Minimum inside bend diameter (25.3.1 main bars, 25.3.2 stirrups and ties)
export const bendDia = (db, kind = 'main') => (kind === 'stirrup' ? (db <= 16 ? 4 * db : 6 * db) : db <= 25 ? 6 * db : db <= 36 ? 8 * db : 10 * db);

// Tension development length (25.4.2.3, spacing and cover >= db with minimum stirrups): psi_t top-bar factor 1.3, psi_e = lambda = 1
export function ld(db, { fc = MAT.fc, fy = MAT.fy, top = false } = {}) {
  const psi = top ? 1.3 : 1;
  const k = db <= 19 ? 2.1 : 1.7;
  return Math.max(300, Math.ceil(((fy * psi) / (k * Math.sqrt(fc))) * db));
}
export const lapTension = (db, o) => Math.max(300, Math.ceil(1.3 * ld(db, o))); // class B splice (25.5.2.1)
export const lapCompression = (db, { fy = MAT.fy } = {}) => Math.max(300, Math.ceil((fy <= 420 ? 0.071 * fy : 0.13 * fy - 24) * db)); // 25.5.5.1
// Standard hook development (25.4.3.1): max(8db, 150, 0.24 fy db / sqrt(fc'))
export const ldh = (db, { fc = MAT.fc, fy = MAT.fy } = {}) => Math.ceil(Math.max(8 * db, 150, (0.24 * fy * db) / Math.sqrt(fc)));

// Approximate moment coefficients, M = c * wu * L^2 (6.5): [positive, negative at support]
export const SUPPORT = {
  sederhana: { label: 'Sederhana (dua tumpuan)', pos: 1 / 8, neg: 1 / 24, shear: 1 },
  satu: { label: 'Menerus satu ujung', pos: 1 / 11, neg: 1 / 10, shear: 1.15 },
  dua: { label: 'Menerus dua ujung', pos: 1 / 16, neg: 1 / 11, shear: 1 },
  kantilever: { label: 'Kantilever', pos: 0, neg: 1 / 2, shear: 1 },
};

// Required tension steel As (mm2) for factored moment Mu (N.mm), width b, effective depth d. phi = 0.9 (tension controlled).
// Returns { as, ok } where ok=false means the section is too small (needs a deeper/wider section).
export function asFlexure(Mu, b, d, { fc = MAT.fc, fy = MAT.fy } = {}) {
  if (Mu <= 0) return { as: 0, ok: true };
  const Rn = Mu / (0.9 * b * d * d), t = 1 - (2 * Rn) / (0.85 * fc);
  if (t < 0) return { as: Infinity, ok: false };
  const rho = ((0.85 * fc) / fy) * (1 - Math.sqrt(t));
  const beta1 = 0.85, rhoMax = ((0.85 * fc) / fy) * beta1 * 0.375; // eps_t >= 0.005 keeps phi = 0.9
  return { as: rho * b * d, ok: rho <= rhoMax };
}
// Minimum flexural steel for beams (9.6.1.2)
export const asMinBeam = (b, d, { fc = MAT.fc, fy = MAT.fy } = {}) => Math.max((0.25 * Math.sqrt(fc)) / fy, 1.4 / fy) * b * d;
// Slab minimum / shrinkage steel (7.6.1.1, fy 420): 0.0018 Ag
export const asMinSlab = (b, h) => 0.0018 * b * h;

export const roundUp = (v, step) => Math.ceil(v / step - 1e-9) * step;
export const roundDown = (v, step) => Math.floor(v / step + 1e-9) * step;
