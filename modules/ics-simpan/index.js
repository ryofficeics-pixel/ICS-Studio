import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group, openP } from '../../core/schema/params.js';
import { cabinet } from '../_lib/cabinet.js';

const schema = { groups: [
  group('dim', 'Dimensi', [num('w', 'Lebar', 900, 300, 3000, 10), num('h', 'Tinggi', 2100, 300, 2600, 10), num('d', 'Kedalaman', 550, 200, 800, 10)]),
  group('con', 'Konstruksi', [num('t', 'Tebal papan', 18, 12, 30, 1), num('plinth', 'Tinggi plinth', 80, 0, 200, 5), bool('back', 'Panel belakang', true), num('backT', 'Tebal panel belakang', 6, 3, 12, 1)]),
  group('in', 'Isi', [num('columns', 'Jumlah kolom', 2, 1, 6, 1, ''), num('shelves', 'Rak per kolom', 3, 0, 10, 1, ''), num('drawers', 'Laci (bawah)', 0, 0, 6, 1, ''), num('drawerH', 'Tinggi laci', 180, 100, 350, 10)]),
  group('fr', 'Pintu', [sel('doors', 'Pintu', 'double', [['none', 'Tanpa pintu'], ['single', 'Tunggal'], ['double', 'Ganda']]), bool('handles', 'Handle', true), openP()]),
] };

export default {
  id: 'ics-simpan', name: 'ICS-Simpan', code: 'SMP', phase: 'F1', description: 'Kabinet dan lemari: pintu, laci, rak, plinth.',
  icon: '<rect x="4" y="3" width="16" height="17" rx="1"/><path d="M12 3v17M4 15h16M9 9v1.5M15 9v1.5M6 20v1.5M18 20v1.5"/>',
  schema, motion: 'open',
  presets: [
    { name: 'Lemari pakaian 2 pintu', params: {} },
    { name: 'Kabinet laci 3', params: { w: 600, h: 900, d: 500, columns: 1, shelves: 0, drawers: 3, doors: 'none' } },
    { name: 'Rak buku terbuka', params: { w: 1200, h: 1800, d: 300, columns: 3, shelves: 4, doors: 'none', handles: false } },
    { name: 'Lemari TV rendah', params: { w: 1800, h: 500, d: 400, columns: 4, shelves: 1, doors: 'single', plinth: 60 } },
  ],
  generate(p) {
    const b = new Builder();
    cabinet(b, { ...p, w: p.w, h: p.h, d: p.d });
    return b.parts;
  },
  envelope: (p) => ({ x: [-p.w / 2, p.w / 2], y: [0, p.h], z: [-p.d / 2, p.d / 2] }),
};
