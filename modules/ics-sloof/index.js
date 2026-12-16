import { beamModule } from '../_lib/beammod.js';

export default beamModule({
  id: 'ics-sloof', layer: 'S-SLOOF', name: 'ICS-Sloof', code: 'SLF', description: 'Sloof pengikat pondasi: ukuran dan besi dari bentang antar pondasi dan beban dinding.',
  icon: '<path d="M3 14h18v4H3zM7 14V8M17 14V8M5 8h4M15 8h4"/>',
  loadNote: 'Beban dinding di atas sloof',
  d: { L: 3000, sw: 300, support: 'dua', trib: 0, slabT: 0, fungsi: 'hunian', wDL: 9, minB: 150, minH: 200, cover: 40 },
  presets: [
    { name: 'Sloof 15/20 bentang 3 m', params: {} },
    { name: 'Sloof 20/30 bentang 4 m', params: { L: 4000, minB: 200, minH: 300, wDL: 12 } },
    { name: 'Sloof bentang 5 m dinding tinggi', params: { L: 5000, minB: 200, minH: 300, wDL: 16 } },
  ],
});
