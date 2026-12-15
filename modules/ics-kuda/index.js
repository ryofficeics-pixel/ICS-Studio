import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';
import { envOf } from '../_lib/env.js';

const RAD = Math.PI / 180;
const schema = { groups: [
  group('dim', 'Kuda-kuda', [num('S', 'Bentang', 9000, 4000, 20000, 500), num('a', 'Kemiringan (°)', 25, 15, 35, 1), num('n', 'Jumlah panel (genap)', 6, 4, 12, 2), sel('type', 'Pola batang diagonal', 'pratt', [['pratt', 'Pratt'], ['howe', 'Howe']])]),
  group('sec', 'Profil', [num('cs', 'Profil batang tepi', 80, 50, 150, 5), num('ws', 'Profil batang isi', 50, 40, 100, 5)]),
  group('row', 'Deret', [num('nt', 'Jumlah kuda-kuda', 3, 1, 8, 1), num('bay', 'Jarak antar kuda-kuda', 4000, 2500, 6000, 100), bool('gord', 'Gording', true)]),
] };

function generate(p) {
  const b = new Builder(), { S, n, cs, ws } = p, R = (S / 2) * Math.tan(p.a * RAD), H = S / 2;
  const xi = (i) => -H + (S * i) / n, yt = (x) => R * (1 - Math.abs(x) / H);
  const zs = Array.from({ length: p.nt }, (_, k) => (k - (p.nt - 1) / 2) * p.bay);
  for (const z of zs) {
    b.box('Batang bawah', 'Batang tepi', 'besi', [-H, H], [-cs / 2, cs / 2], [z - cs / 2, z + cs / 2]);
    for (const s of [-1, 1]) b.member('Batang atas', 'Batang tepi', 'besi', [s * H, 0, z], [0, R, z], cs, cs);
    for (let i = 1; i < n; i++) b.box('Batang tegak', 'Batang isi', 'besi', [xi(i) - ws / 2, xi(i) + ws / 2], [cs / 2, Math.max(cs / 2 + 10, yt(xi(i)) - cs / 2)], [z - ws / 2, z + ws / 2]);
    for (let i = 1; i < n / 2; i++) { // panel 0 (heel) has no diagonal: it would lie along a chord
      const a = p.type === 'pratt' ? [xi(i), yt(xi(i))] : [xi(i), 0], c = p.type === 'pratt' ? [xi(i + 1), 0] : [xi(i + 1), yt(xi(i + 1))];
      for (const s of [-1, 1]) b.member('Batang diagonal', 'Batang isi', 'besi', [s * a[0], a[1], z], [s * c[0], c[1], z], ws, ws);
    }
  }
  if (p.gord && p.nt > 1) {
    const L = (p.nt - 1) * p.bay + 400;
    for (let i = 0; i <= n; i++) b.box('Gording', 'Gording', 'bajaringan', [xi(i) - 25, xi(i) + 25], [yt(xi(i)) + cs / 2 + 40, yt(xi(i)) + cs / 2 + 90], [-L / 2, L / 2]);
  }
  return b.parts;
}

export default {
  id: 'ics-kuda', layer: 'S-STEEL', name: 'ICS-Kuda', code: 'KDA', phase: 'F7', description: 'Kuda-kuda baja pola Pratt atau Howe, deret kuda-kuda dan gording.',
  icon: '<path d="M2 17h20M2 17L12 5l10 12M7 17l5-12M17 17L12 5M9.5 17v-7M14.5 17v-7"/>',
  schema,
  presets: [
    { name: 'Kuda-kuda 9 m Pratt', params: {} },
    { name: 'Gudang 15 m Howe', params: { S: 15000, n: 8, type: 'howe', cs: 100, a: 20, nt: 5 } },
    { name: 'Kuda-kuda tunggal', params: { nt: 1, gord: false } },
  ],
  generate,
  envelope: envOf(generate),
  info(p) { const parts = generate(p), len = parts.reduce((s, q) => s + Math.max(q.w, q.h, q.d) / 1000, 0); return [{ label: 'Tinggi puncak', value: `${Math.round((p.S / 2) * Math.tan(p.a * RAD))} mm` }, { label: 'Total panjang batang', value: `${len.toFixed(1)} m` }]; },
};
