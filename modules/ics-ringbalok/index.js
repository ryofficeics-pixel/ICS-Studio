import { beamModule } from '../_lib/beammod.js';

export default beamModule({
  id: 'ics-ringbalok', layer: 'S-RING', name: 'ICS-Ringbalok', code: 'RBL', description: 'Ring balok di atas dinding: beban atap dan dinding, besi minimum 4 batang, begel kait 135°.',
  icon: '<path d="M3 12h18M3 12l4-4h10l4 4M7 12v4M17 12v4"/>',
  loadNote: 'Beban atap / dinding di atas ring balok', dsList: [6, 8, 10], minDia: 10,
  d: { L: 3000, sw: 150, support: 'dua', trib: 0, slabT: 0, fungsi: 'atap', wDL: 4, minB: 150, minH: 150, ds: 0, cover: 40 },
  presets: [
    { name: 'Ring balok 15/15 bentang 3 m', params: {} },
    { name: 'Ring balok 15/20 bentang 4 m', params: { L: 4000, minH: 200, wDL: 6 } },
    { name: 'Ring balok 20/30 beban atap berat', params: { L: 5000, minB: 200, minH: 300, wDL: 10 } },
  ],
});
