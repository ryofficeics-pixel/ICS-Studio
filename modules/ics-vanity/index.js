import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group, openP } from '../../core/schema/params.js';
import { cabinet } from '../_lib/cabinet.js';

const schema = { groups: [
  group('dim', 'Dimensi', [num('w', 'Lebar', 900, 500, 1800, 50), num('h', 'Tinggi kabinet', 780, 500, 900, 10), num('d', 'Kedalaman', 480, 380, 600, 10), num('tt', 'Tebal meja', 30, 20, 50, 2)]),
  group('cab', 'Kabinet', [
    sel('doors', 'Pintu', 'double', [['none', 'Terbuka'], ['single', 'Tunggal'], ['double', 'Ganda']]), num('drawers', 'Laci', 0, 0, 3, 1, ''), openP(),
    bool('hung', 'Menggantung (tanpa plinth)', false), num('hungH', 'Tinggi gantung', 350, 200, 500, 10), num('shelves', 'Rak', 1, 0, 3, 1, '')]),
  group('fix', 'Wastafel & cermin', [num('basins', 'Jumlah wastafel', 1, 1, 2, 1, ''), bool('mirror', 'Cermin', true), num('mh', 'Tinggi cermin', 800, 400, 1200, 50), num('my', 'Tinggi dari meja', 200, 100, 400, 50)]),
] };
const OV = 20, BASIN_H = 120, FAUCET = 200;

export default {
  id: 'ics-vanity', name: 'ICS-Vanity', code: 'VNT', phase: 'F3', description: 'Vanity kamar mandi: kabinet, meja, wastafel, cermin.',
  icon: '<path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4zM9 12V6a2 2 0 014 0M3 4h6"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Vanity 90', params: {} },
    { name: 'Vanity ganda 150', params: { w: 1500, basins: 2, doors: 'double', drawers: 1 } },
    { name: 'Vanity gantung', params: { hung: true, doors: 'none', drawers: 2, w: 700 } },
    { name: 'Vanity laci', params: { drawers: 2, doors: 'none', shelves: 0, w: 600 } },
  ],
  generate(p) {
    const b = new Builder(), oy = p.hung ? p.hungH : 0, yt = oy + p.h, d = p.d;
    cabinet(b, { w: p.w, h: p.h, d: d - OV, oz: -OV / 2, oy, plinth: p.hung ? 0 : 70, columns: p.basins, shelves: p.shelves, drawers: p.drawers, drawerH: 160, doors: p.doors, open: p.open, grp: (n) => `Kabinet ${n}` });
    b.box('Meja', 'Meja', 'batu', [-p.w / 2, p.w / 2], [yt, yt + p.tt], [-d / 2, d / 2]);
    const top = yt + p.tt, dia = Math.min(400, d - 200, p.w / p.basins - 40), zc = -d / 2 + 90 + dia / 2;
    for (let i = 0; i < p.basins; i++) {
      const x = -p.w / 2 + ((i + 0.5) * p.w) / p.basins;
      b.cyl('Wastafel', 'Wastafel', 'keramik', dia, [top, top + BASIN_H], x, zc);
      b.box('Keran', 'Wastafel', 'hardware', [x - 20, x + 20], [top, top + FAUCET], [-d / 2 + 10, -d / 2 + 50]);
    }
    if (p.mirror) b.box('Cermin', 'Cermin', 'kaca', [-p.w / 2, p.w / 2], [top + p.my, top + p.my + p.mh], [-d / 2 - 6, -d / 2]);
    return b.parts;
  },
  envelope(p) {
    const top = (p.hung ? p.hungH : 0) + p.h + p.tt;
    return { x: [-p.w / 2, p.w / 2], y: [0, Math.max(top + FAUCET, p.mirror ? top + p.my + p.mh : 0, top + BASIN_H)], z: [-p.d / 2 - 6, p.d / 2] };
  },
};
