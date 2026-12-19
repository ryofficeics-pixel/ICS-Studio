import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group, openP } from '../../core/schema/params.js';
import { cabinet } from '../_lib/cabinet.js';

const schema = { groups: [
  group('dim', 'Island', [num('w', 'Panjang', 2000, 1000, 3600, 100), num('d', 'Kedalaman kabinet', 700, 500, 1000, 50), num('h', 'Tinggi kabinet', 870, 800, 950, 10), num('tt', 'Tebal meja', 40, 20, 60, 2)]),
  group('top', 'Meja', [num('ov', 'Overhang sisi duduk', 300, 0, 450, 10), num('ovf', 'Overhang sisi depan', 20, 0, 60, 5)]),
  group('cab', 'Kabinet', [num('drawers', 'Laci', 2, 0, 4, 1, ''), bool('doors', 'Pintu (sisi depan)', true), openP()]),
  group('stool', 'Bangku', [num('stools', 'Jumlah bangku', 3, 0, 6, 1, ''), num('sth', 'Tinggi dudukan', 650, 550, 750, 10)]),
] };
const SR = 175, GAP = 30;

const nStools = (p) => Math.min(p.stools, Math.floor(p.w / 400));

export default {
  id: 'ics-island', name: 'ICS-Island', code: 'ISL', phase: 'F3', description: 'Island dapur dengan meja overhang dan bangku.',
  icon: '<rect x="3" y="9" width="18" height="6" rx="1"/><path d="M5 15v4M19 15v4M8 9V6M16 9V6"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Island 2 m', params: {} },
    { name: 'Island panjang 3 m', params: { w: 3000, stools: 5, d: 800 } },
    { name: 'Island tanpa bangku', params: { stools: 0, ov: 0 } },
    { name: 'Island sarapan', params: { w: 1600, ov: 400, stools: 3, drawers: 0 } },
  ],
  generate(p) {
    const b = new Builder(), cb = new Builder();
    cabinet(cb, { w: p.w, h: p.h, d: p.d, plinth: 100, columns: Math.max(1, Math.round(p.w / 700)), shelves: 1, drawers: p.drawers, drawerH: 200, doors: p.doors ? 'single' : 'none', open: p.open });
    // Cabinet fronts face -z (kitchen side); the back panel faces the seating side (+z).
    b.merge(cb.parts, 'Kabinet', [0, 0, 0], 180);
    b.box('Meja', 'Meja', 'batu', [-p.w / 2, p.w / 2], [p.h, p.h + p.tt], [-p.d / 2 - p.ovf, p.d / 2 + p.ov]);
    const n = nStools(p), zc = p.d / 2 + SR + GAP;
    for (let i = 0; i < n; i++) {
      const x = -p.w / 2 + ((i + 0.5) * p.w) / n;
      b.cyl('Dudukan bangku', 'Bangku', 'busa', SR * 2, [p.sth - 40, p.sth], x, zc);
      b.cyl('Tiang bangku', 'Bangku', 'logam', 50, [40, p.sth - 40], x, zc);
      b.cyl('Alas bangku', 'Bangku', 'logam', 300, [0, 40], x, zc);
    }
    return b.parts;
  },
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [0, p.h + p.tt], z: [-p.d / 2 - p.ovf, p.d / 2 + Math.max(p.ov, nStools(p) ? 2 * SR + GAP : 0)] }),
};
