import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('mat', 'Kasur', [num('w', 'Lebar kasur', 1600, 900, 2000, 100), num('l', 'Panjang kasur', 2000, 1900, 2100, 50), num('mt', 'Tebal kasur', 220, 120, 350, 10), num('pillows', 'Bantal', 2, 0, 4, 1, '')]),
  group('frm', 'Rangka', [num('legH', 'Tinggi kaki', 180, 60, 300, 10), num('rh', 'Tinggi rel rangka', 150, 100, 250, 10), num('slats', 'Jumlah reng kasur', 12, 6, 24, 1, '')]),
  group('hb', 'Headboard', [num('hbH', 'Tinggi headboard (dari lantai)', 1100, 700, 1600, 50), num('hbT', 'Tebal headboard', 40, 18, 80, 2), bool('padded', 'Bantalan jok', true)]),
] };
const RT = 40, SLT = 20, PW = 600, PD = 400, PH = 120, PADT = 30;

export default {
  id: 'ics-tidur', name: 'ICS-Tidur', code: 'TDR', phase: 'F3', description: 'Tempat tidur dengan headboard, rangka, reng, kasur.',
  icon: '<path d="M3 18V8M3 14h18v4M21 14v-3a3 3 0 00-3-3h-8v6"/><circle cx="7" cy="11" r="2"/>',
  schema,
  presets: [
    { name: 'Queen 160', params: {} },
    { name: 'Single 90', params: { w: 900, l: 2000, pillows: 1, hbH: 900 } },
    { name: 'King 180 tinggi', params: { w: 1800, hbH: 1400, mt: 280, legH: 240 } },
    { name: 'Minimalis tanpa bantalan', params: { padded: false, hbH: 800, hbT: 24, legH: 100 } },
  ],
  generate(p) {
    const b = new Builder(), W = p.w, L = p.l, hw = W / 2 + RT, yr = p.legH, yt = yr + p.rh;
    for (const sx of [-1, 1]) {
      b.box('Rel samping', 'Rangka', 'rangka', sx < 0 ? [-hw, -W / 2] : [W / 2, hw], [yr, yt], [-L / 2 - RT, L / 2 + RT]);
      for (const sz of [-1, 1]) b.box('Kaki', 'Rangka', 'rangka', sx < 0 ? [-hw, -hw + 60] : [hw - 60, hw], [0, yr], sz < 0 ? [-L / 2 - RT, -L / 2 - RT + 60] : [L / 2 + RT - 60, L / 2 + RT]);
    }
    b.box('Rel kepala', 'Rangka', 'rangka', [-W / 2, W / 2], [yr, yt], [-L / 2 - RT, -L / 2]);
    b.box('Rel kaki', 'Rangka', 'rangka', [-W / 2, W / 2], [yr, yt], [L / 2, L / 2 + RT]);
    const sw = 60, gap = (L - p.slats * sw) / (p.slats + 1);
    for (let i = 0; i < p.slats; i++) { const z = -L / 2 + gap * (i + 1) + sw * i; b.box('Reng kasur', 'Rangka', 'rangka', [-hw, hw], [yt, yt + SLT], [z, z + sw]); }
    const ym = yt + SLT, ytop = ym + p.mt;
    b.box('Kasur', 'Kasur', 'busa', [-W / 2, W / 2], [ym, ytop], [-L / 2, L / 2]);
    const n = Math.min(p.pillows, Math.floor(W / PW));
    for (let i = 0; i < n; i++) { const g = (W - n * PW) / (n + 1), x = -W / 2 + g * (i + 1) + PW * i; b.box('Bantal', 'Kasur', 'kain', [x, x + PW], [ytop, ytop + PH], [-L / 2 + 20, -L / 2 + 20 + PD]); }
    b.box('Headboard', 'Headboard', 'multipleks', [-hw, hw], [0, p.hbH], [-L / 2 - RT - p.hbT, -L / 2 - RT]);
    if (p.padded) b.box('Bantalan headboard', 'Headboard', 'busa', [-W / 2, W / 2], [ym, Math.max(ym + 200, p.hbH - 80)], [-L / 2 - RT, -L / 2 - RT + PADT]);
    return b.parts;
  },
  envelope(p) {
    const hw = p.w / 2 + RT, top = Math.max(p.hbH, p.legH + p.rh + SLT + p.mt + (p.pillows ? PH : 0), p.legH + p.rh + SLT + 200 + 0);
    return { x: [-hw, hw], y: [0, Math.max(top, p.hbH)], z: [-p.l / 2 - RT - p.hbT, p.l / 2 + RT] };
  },
};
