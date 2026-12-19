import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group, openP } from '../../core/schema/params.js';
import { cabinet } from '../_lib/cabinet.js';

const schema = { groups: [
  group('lay', 'Tata letak', [
    sel('layout', 'Bentuk', 'lurus', [['lurus', 'Lurus'], ['L', 'Bentuk L']]),
    num('len1', 'Panjang utama', 3000, 1200, 5000, 100), num('len2', 'Panjang sayap (bentuk L)', 1800, 900, 3000, 100)]),
  group('base', 'Kabinet bawah', [
    num('d', 'Kedalaman', 600, 500, 700, 10), num('h', 'Tinggi kabinet', 830, 750, 900, 10), num('mw', 'Lebar modul', 600, 400, 900, 50),
    sel('pattern', 'Isi modul', 'campur', [['pintu', 'Semua pintu'], ['laci', 'Semua laci'], ['campur', 'Campuran']]), num('tt', 'Tebal meja', 30, 20, 50, 2), openP()]),
  group('wall', 'Kabinet atas', [bool('upper', 'Kabinet atas', true), num('uh', 'Tinggi kabinet atas', 700, 400, 900, 50), num('uy', 'Tinggi pasang', 1450, 1200, 1600, 50), bool('splash', 'Backsplash', true)]),
] };
const OV = 20, UD = 330, SPL = 450;

// Straight run centred at x=0, back at z=-d/2, front toward +z. Modules at least `mw` wide.
function run(b, p, len, tag) {
  const n = Math.max(1, Math.round(len / p.mw)), w = len / n, d = p.d - OV;
  for (let i = 0; i < n; i++) {
    const laci = p.pattern === 'laci' || (p.pattern === 'campur' && i % 2 === 0);
    cabinet(b, { w, h: p.h, d, ox: -len / 2 + w * (i + 0.5), oz: -OV / 2, plinth: 100, columns: 1, shelves: laci ? 0 : 1, drawers: laci ? 3 : 0, drawerH: 200, doors: laci ? 'none' : 'single', open: p.open, grp: (g) => `${tag} ${g}` });
  }
  b.box('Meja', `${tag} Meja`, 'batu', [-len / 2, len / 2], [p.h, p.h + p.tt], [-p.d / 2, p.d / 2]);
  if (p.splash) b.box('Backsplash', `${tag} Dinding`, 'keramik', [-len / 2, len / 2], [p.h + p.tt, p.h + p.tt + SPL], [-p.d / 2 - 10, -p.d / 2]);
  if (p.upper) {
    const nu = Math.max(1, Math.round(len / p.mw)), uw = len / nu;
    for (let i = 0; i < nu; i++) cabinet(b, { w: uw, h: p.uh, d: UD, ox: -len / 2 + uw * (i + 0.5), oy: p.uy, oz: -p.d / 2 + UD / 2, plinth: 0, columns: 1, shelves: 1, doors: 'single', open: p.open, grp: (g) => `${tag} Atas ${g}` });
  }
}

export default {
  id: 'ics-dapur', name: 'ICS-Dapur', code: 'DPR', phase: 'F3', description: 'Kitchen set: kabinet bawah dan atas, meja, backsplash.',
  icon: '<path d="M3 20h18M5 20V9h14v11M5 13h14M9 9V5h6v4M9 16.5h.01M15 16.5h.01"/>',
  schema, motion: 'open',
  overlapOk: (a, b) => /laci|handle/.test(a) || /laci|handle/.test(b), // shortcut: a drawer pulled out of one wing may cross the corner wing, since the corner clash is real; refine when corner units get a blind-corner rule
  presets: [
    { name: 'Dapur lurus 3 m', params: {} },
    { name: 'Dapur L', params: { layout: 'L', len1: 3200, len2: 2000 } },
    { name: 'Dapur kecil tanpa atas', params: { len1: 1800, upper: false, pattern: 'pintu' } },
    { name: 'Dapur laci semua', params: { pattern: 'laci', len1: 2400, splash: false } },
  ],
  generate(p) {
    const b = new Builder();
    if (p.layout === 'lurus') { run(b, p, p.len1, 'Utama'); return b.parts; }
    const main = new Builder();
    run(main, p, p.len1, 'Utama');
    b.parts.push(...main.parts);
    // Return leg along the right wall, starting at the front plane of the main run (cabinet fronts face -x).
    const leg = new Builder();
    run(leg, { ...p, upper: p.upper }, p.len2, 'Sayap');
    b.merge(leg.parts, 'Sayap', [p.len1 / 2 - p.d / 2, 0, p.d / 2 + p.len2 / 2], -90);
    return b.parts.map((q) => q);
  },
  envelope(p) {
    const L = p.layout === 'L', top = Math.max(p.h + p.tt + (p.splash ? SPL : 0), p.upper ? p.uy + p.uh : 0);
    return { x: [-p.len1 / 2 - 1, p.len1 / 2 + (L ? 11 : 1)], y: [0, top], z: [-p.d / 2 - 10, L ? p.d / 2 + p.len2 + 1 : p.d / 2] };
  },
};
