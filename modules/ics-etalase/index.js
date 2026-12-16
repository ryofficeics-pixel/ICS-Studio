import { Builder } from '../../core/geometry/parts.js';
import { num, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const BH = 300, PS = 30, GL = 8;
const schema = { groups: [
  group('size', 'Ukuran', [num('W', 'Lebar', 1200, 600, 2400, 50), num('D', 'Kedalaman', 500, 350, 700, 10), num('H', 'Tinggi total', 1000, 700, 1400, 50)]),
  group('opt', 'Isi', [num('nt', 'Rak kaca', 2, 1, 4, 1), bool('led', 'Strip lampu', true)]),
] };

function generate(p) {
  const b = new Builder(), { W, D, H, nt } = p, hw = W / 2, hd = D / 2, yt = H - GL, gh = (yt - BH) / (nt + 1);
  b.box('Alas kabinet', 'Kabinet', 'mdf', [-hw, hw], [0, BH], [-hd, hd]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('Tiang kusen', 'Rangka', 'kusen-alu', sx < 0 ? [-hw, -hw + PS] : [hw - PS, hw], [BH, yt], sz < 0 ? [-hd, -hd + PS] : [hd - PS, hd]);
  for (const s of [-1, 1]) {
    b.box('Kaca depan belakang', 'Kaca', 'kaca', [-hw + PS, hw - PS], [BH, yt], s < 0 ? [-hd, -hd + GL] : [hd - GL, hd]);
    b.box('Kaca samping', 'Kaca', 'kaca', s < 0 ? [-hw, -hw + GL] : [hw - GL, hw], [BH, yt], [-hd + PS, hd - PS]);
  }
  b.box('Kaca atas', 'Kaca', 'kaca', [-hw, hw], [yt, H], [-hd, hd]);
  for (let k = 1; k <= nt; k++) b.box('Rak kaca', 'Rak', 'kaca', [-hw + PS, hw - PS], [BH + k * gh - GL / 2, BH + k * gh + GL / 2], [-hd + PS, hd - PS]);
  if (p.led) b.box('Strip lampu', 'Lampu', 'lampu', [-hw + PS, hw - PS], [yt - 10, yt], [-hd + 40, -hd + 60]);
  return b.parts;
}

export default {
  id: 'ics-etalase', layer: 'A-FURN', name: 'ICS-Etalase', code: 'ETL', phase: 'F10', description: 'Etalase kaca: kabinet alas, kusen aluminium, kaca, rak kaca, strip lampu.',
  icon: '<path d="M5 3h14v13H5zM5 16h14v5H5zM5 9h14"/>',
  schema,
  presets: [
    { name: 'Etalase 1,2 m', params: {} },
    { name: 'Etalase toko 2 m', params: { W: 2000, H: 1200, nt: 3 } },
    { name: 'Etalase meja kecil', params: { W: 700, D: 400, H: 800, nt: 1, led: false } },
  ],
  generate,
  envelope: envOf(generate),
  info: (p) => [{ label: 'Jumlah rak kaca', value: String(p.nt) }],
};
