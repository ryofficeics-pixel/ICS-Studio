import { Builder, swingDeg } from '../../core/geometry/parts.js';
import { num, sel, bool, group, openP } from '../../core/schema/params.js';

const PS = 60, BAR = 20;
const schema = { groups: [
  group('dim', 'Dimensi', [num('L', 'Panjang pagar', 8000, 6000, 20000, 500), num('H', 'Tinggi pagar', 1800, 1000, 2400, 50), num('bw', 'Tinggi tembok bawah', 500, 0, 800, 50), num('ps', 'Jarak tiang maks.', 2500, 1500, 3000, 100)]),
  group('fill', 'Isian', [sel('fill', 'Isian', 'tegak', [['tegak', 'Besi tegak'], ['datar', 'Besi horizontal']]), num('gap', 'Celah antar besi', 110, 60, 200, 10)]),
  group('gate', 'Gerbang', [bool('gate', 'Ada gerbang', true), num('gw', 'Lebar gerbang', 3500, 2500, 4000, 100), sel('gp', 'Posisi gerbang', 'tengah', [['kiri', 'Kiri'], ['tengah', 'Tengah'], ['kanan', 'Kanan']]), openP('Buka gerbang (ayun)')]),
] };

// x of posts (centres) and which spans are gate
function layout(p) {
  const x0 = -p.L / 2 + PS / 2, x1 = p.L / 2 - PS / 2;
  let g = null;
  if (p.gate) { const a = p.gp === 'kiri' ? x0 : p.gp === 'kanan' ? x1 - p.gw : -p.gw / 2; g = [a, a + p.gw]; }
  const cuts = g ? [x0, g[0], g[1], x1].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b) : [x0, x1];
  const posts = [cuts[0]], spans = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const isGate = g && cuts[i] === g[0] && cuts[i + 1] === g[1], n = isGate ? 1 : Math.ceil((cuts[i + 1] - cuts[i]) / p.ps);
    for (let k = 1; k <= n; k++) { const x = cuts[i] + ((cuts[i + 1] - cuts[i]) * k) / n; spans.push({ a: posts[posts.length - 1], b: x, gate: isGate }); posts.push(x); }
  }
  return { posts, spans };
}

function generate(p) {
  const b = new Builder(), { H, bw, fill, gap } = p, { posts, spans } = layout(p);
  for (const x of posts) b.box('Tiang', 'Tiang', 'besi', [x - PS / 2, x + PS / 2], [0, H], [-PS / 2, PS / 2]);
  for (const s of spans) {
    const i0 = b.parts.length, xa = s.a + PS / 2, xb = s.b - PS / 2, gr = s.gate ? 'Gerbang' : 'Pagar', yb = s.gate ? 100 : bw;
    if (!s.gate && bw > 0) b.box('Tembok bawah', 'Tembok', 'dinding', [xa, xb], [0, bw], [-75, 75]);
    b.box('Rel atas', gr, 'besi', [xa, xb], [H - 40, H], [-20, 20]);
    b.box('Rel bawah', gr, 'besi', [xa, xb], [yb, yb + 40], [-20, 20]);
    const y0 = yb + 40, y1 = H - 40;
    if (fill === 'tegak') {
      const n = Math.max(1, Math.floor((xb - xa) / (BAR + gap)));
      for (let k = 0; k < n; k++) { const x = xa + ((xb - xa) * (k + 0.5)) / n; b.box('Besi tegak', gr, 'besi', [x - BAR / 2, x + BAR / 2], [y0, y1], [-10, 10]); }
    } else {
      const n = Math.max(1, Math.floor((y1 - y0) / (BAR + gap)));
      for (let k = 0; k < n; k++) { const y = y0 + ((y1 - y0) * (k + 0.5)) / n; b.box('Besi datar', gr, 'besi', [xa, xb], [y - BAR / 2, y + BAR / 2], [-10, 10]); }
    }
    if (s.gate && p.open) b.turn(i0, s.a, PS / 2 + 25, -swingDeg(p.open)); // one leaf hinged on the left post's front face, opens outward
  }
  return b.parts;
}

export default {
  id: 'ics-pagar', layer: 'C-FENC', name: 'ICS-Pagar', code: 'PGR', phase: 'F7', description: 'Pagar tembok dan besi dengan gerbang geser/ayun: tiang, rel, isian.',
  icon: '<path d="M3 20V8l3-3 3 3v12M9 20V8l3-3 3 3v12M15 20V8l3-3 3 3v12M3 14h18"/>',
  schema,
  presets: [
    { name: 'Pagar 8 m + gerbang tengah', params: {} },
    { name: 'Pagar besi tinggi, tanpa tembok', params: { bw: 0, H: 2000, fill: 'datar', gp: 'kiri' } },
    { name: 'Pagar panjang tanpa gerbang', params: { L: 15000, gate: false, bw: 600 } },
  ],
  generate, motion: 'open',
  envelope: (p) => ({ x: [-p.L / 2, p.L / 2], y: [0, p.H], z: p.bw > 0 ? [-75, 75] : [-PS / 2, PS / 2] }),
  info: (p) => [{ label: 'Jumlah tiang', value: String(layout(p).posts.length) }, { label: 'Panjang bersih', value: `${(p.L / 1000).toFixed(1)} m` }],
};
