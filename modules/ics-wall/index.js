import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Dinding', [num('w', 'Lebar dinding', 3000, 600, 6000, 100), num('h', 'Tinggi dinding', 2700, 1800, 4000, 100)]),
  group('pnl', 'Panel', [
    sel('style', 'Gaya', 'alur', [['datar', 'Panel datar'], ['alur', 'Panel alur (bilah vertikal)'], ['kisi', 'Kisi horizontal'], ['wainscot', 'Wainscot bawah']]),
    num('mod', 'Lebar modul', 600, 200, 1200, 50), num('gap', 'Spasi antar modul', 5, 0, 30, 1), num('slat', 'Lebar bilah', 40, 20, 100, 5),
    num('groove', 'Lebar alur', 10, 5, 40, 1), num('tp', 'Tebal panel', 15, 9, 25, 1), num('wh', 'Tinggi wainscot', 900, 600, 1500, 50)]),
  group('back', 'Dasar', [bool('backing', 'Papan dasar', true), num('tb', 'Tebal papan dasar', 12, 9, 18, 1)]),
] };

export default {
  id: 'ics-wall', layer: 'A-WALL', name: 'ICS-Wall', code: 'WAL', phase: 'F2', description: 'Panel dinding: modul, alur, spasi.',
  icon: '<rect x="3" y="4" width="18" height="16"/><path d="M7 4v16M11 4v16M15 4v16M19 4v16"/>',
  schema,
  presets: [
    { name: 'Panel alur 3 m', params: {} },
    { name: 'Panel datar modul 600', params: { style: 'datar', gap: 3 } },
    { name: 'Kisi horizontal', params: { style: 'kisi', slat: 30, groove: 20 } },
    { name: 'Wainscot', params: { style: 'wainscot', mod: 800, wh: 1000 } },
  ],
  generate(p) {
    const b = new Builder(), tb = p.backing ? p.tb : 0, W = p.w, X0 = -W / 2;
    if (p.backing) {
      const cols = Math.ceil(W / 1220), rows = Math.ceil(p.h / 2440), cw = W / cols, rh = p.h / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) b.box('Papan dasar', 'Dasar', 'multipleks', [X0 + i * cw, X0 + (i + 1) * cw], [j * rh, (j + 1) * rh], [0, tb]);
    }
    const zf = [tb, tb + p.tp], ph = p.style === 'wainscot' ? p.wh : p.h;
    if (p.style === 'kisi') {
      const n = Math.max(1, Math.floor((p.h + p.groove) / (p.slat + p.groove))), sh = (p.h - (n - 1) * p.groove) / n;
      for (let k = 0; k < n; k++) b.box('Bilah kisi', 'Panel', 'kayu', [X0, X0 + W], [k * (sh + p.groove), k * (sh + p.groove) + sh], zf);
    } else {
      const nm = Math.max(1, Math.floor((W + p.gap) / (p.mod + p.gap))), mw = (W - (nm - 1) * p.gap) / nm;
      for (let i = 0; i < nm; i++) {
        const xa = X0 + i * (mw + p.gap);
        if (p.style === 'alur') {
          const k = Math.max(1, Math.floor((mw + p.groove) / (p.slat + p.groove))), sw = (mw - (k - 1) * p.groove) / k;
          for (let s = 0; s < k; s++) b.box('Bilah alur', 'Panel', 'mdf', [xa + s * (sw + p.groove), xa + s * (sw + p.groove) + sw], [0, ph], zf);
        } else b.box('Panel modul', 'Panel', 'mdf', [xa, xa + mw], [0, ph], zf);
      }
      if (p.style === 'wainscot') b.box('List atas', 'Panel', 'kayu', [X0, X0 + W], [ph, ph + 40], [tb, tb + p.tp + 12]);
    }
    return b.parts;
  },
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [0, p.style === 'wainscot' ? Math.max(p.h, p.wh + 40) : p.h], z: [0, (p.backing ? p.tb : 0) + p.tp + 12] }),
};
