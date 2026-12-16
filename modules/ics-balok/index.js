import { beamModule } from '../_lib/beammod.js';

export default beamModule({
  id: 'ics-balok', layer: 'S-BEAM', name: 'ICS-Balok', code: 'BLK', description: 'Balok beton adaptif: bentang dan beban menentukan ukuran, besi pokok, begel kait 135°, dan schedule.',
  icon: '<path d="M3 9h18v6H3zM6 9v6M10 9v6M14 9v6M18 9v6"/>',
  d: { L: 4000, support: 'sederhana', trib: 3, slabT: 120, fungsi: 'hunian', wDL: 8, minB: 200, minH: 300 },
  presets: [
    { name: 'Balok induk 4 m (sederhana)', params: {} },
    { name: 'Balok menerus 6 m', params: { L: 6000, support: 'dua', minB: 250, minH: 400, fungsi: 'kantor' } },
    { name: 'Balok anak 3 m', params: { L: 3000, trib: 2, minB: 150, minH: 250, wDL: 0 } },
    { name: 'Balok bentang lebar 8 m', params: { L: 8000, support: 'dua', trib: 4, fungsi: 'kantor', minB: 300, minH: 600 } },
    { name: 'Balok kantilever 1,5 m', params: { L: 1500, support: 'kantilever', trib: 1.5, fungsi: 'balkon', wDL: 3, minB: 200, minH: 300 } },
    { name: 'Latei 1,5 m', params: { L: 1500, support: 'sederhana', trib: 0, slabT: 0, wDL: 4, minB: 150, minH: 150, sw: 150, ds: 6 } },
  ],
});
