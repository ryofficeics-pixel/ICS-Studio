import { Builder } from '../../core/geometry/parts.js';
import { num, sel, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('room', 'Ruang', [num('ceil', 'Tinggi plafon', 3000, 2400, 4500, 100)]),
  group('shade', 'Tudung', [
    sel('shape', 'Bentuk', 'dome', [['drum', 'Drum'], ['dome', 'Kubah'], ['globe', 'Bola']]),
    sel('mat', 'Bahan', 'kain', [['kain', 'Kain'], ['kaca', 'Kaca'], ['logam', 'Logam']]),
    num('dia', 'Diameter', 400, 150, 800, 10), num('sh', 'Tinggi tudung', 250, 100, 600, 10)]),
  group('cl', 'Susunan', [num('count', 'Jumlah lampu', 1, 1, 5, 1, ''), num('sp', 'Jarak antar lampu', 600, 300, 1200, 50), num('drop', 'Panjang kabel', 1000, 300, 2000, 50), num('stag', 'Selisih tinggi antar lampu', 0, 0, 400, 50)]),
] };
const BANDS = 8, CAN = 120;

const shadeBottom = (p, i) => p.ceil - 20 - (p.drop + (i % 3) * p.stag) - p.sh;

export default {
  id: 'ics-pendant', name: 'ICS-Pendant', code: 'PND', phase: 'F5', description: 'Lampu gantung: drum, kubah, bola; satu atau susunan.',
  icon: '<path d="M12 2v8M7 20a5 5 0 0110 0zM9 20h6M12 14v3"/>',
  schema,
  presets: [
    { name: 'Kubah tunggal', params: {} },
    { name: 'Drum meja makan', params: { shape: 'drum', dia: 600, sh: 200, mat: 'logam' } },
    { name: 'Bola 3 bertingkat', params: { shape: 'globe', mat: 'kaca', dia: 250, sh: 250, count: 3, stag: 200, sp: 500 } },
    { name: 'Susunan 5 kubah', params: { count: 5, dia: 300, sh: 200, sp: 450, drop: 800 } },
  ],
  generate(p) {
    const b = new Builder(), n = p.count;
    if (n > 1) b.box('Kanopi', 'Kanopi', 'logam', [-((n - 1) * p.sp) / 2 - CAN / 2, ((n - 1) * p.sp) / 2 + CAN / 2], [p.ceil - 20, p.ceil], [-CAN / 4, CAN / 4]);
    else b.cyl('Kanopi', 'Kanopi', 'logam', CAN, [p.ceil - 20, p.ceil]);
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i - (n - 1) / 2) * p.sp, yb = shadeBottom(p, i), yt = yb + p.sh;
      b.cyl('Kabel', 'Kabel', 'logam', 6, [yt, p.ceil - 20], x, 0);
      if (p.shape === 'drum') b.cyl('Tudung', 'Tudung', p.mat, p.dia, [yb, yt], x, 0);
      else {
        const h = p.sh / BANDS;
        for (let k = 0; k < BANDS; k++) {
          const u = (k + 0.5) / BANDS; // 0 = bottom edge, 1 = top
          const dia = p.shape === 'dome' ? p.dia * (1 - 0.7 * u * u) : p.dia * Math.max(0.25, Math.sin(Math.PI * (0.15 + 0.7 * u)));
          b.cyl('Tudung', 'Tudung', p.mat, dia, [yb + k * h, yb + (k + 1) * h], x, 0);
        }
      }
      b.cyl('Bohlam', 'Lampu', 'lampu', 60, [yb + 20, yb + 110], x, 0);
    }
    return b.parts;
  },
  envelope(p) {
    const w = ((p.count - 1) * p.sp) / 2 + p.dia / 2;
    const low = Math.min(...Array.from({ length: p.count }, (_, i) => shadeBottom(p, i)));
    return { x: [-Math.max(w, CAN / 2), Math.max(w, CAN / 2)], y: [low, p.ceil], z: [-Math.max(p.dia, CAN) / 2, Math.max(p.dia, CAN) / 2] };
  },
};
