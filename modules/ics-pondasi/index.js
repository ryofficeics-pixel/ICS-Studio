import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const COVER = 40, SL = 1500;
const schema = { groups: [
  group('foot', 'Footplat', [num('fw', 'Lebar footplat', 1200, 600, 2500, 50), num('ft', 'Tebal footplat', 300, 200, 600, 10)]),
  group('col', 'Kolom pedestal', [num('cs', 'Ukuran kolom', 300, 200, 500, 25), num('ch', 'Tinggi di atas footplat', 1500, 700, 3000, 100)]),
  group('sloof', 'Sloof', [bool('sloof', 'Sloof ke empat arah', true), num('sw', 'Lebar sloof', 200, 150, 300, 25), num('sh', 'Tinggi sloof', 300, 200, 500, 25)]),
  group('rebar', 'Tulangan', [bool('rebar', 'Tampilkan tulangan', true), sel('nb', 'Tulangan pokok kolom', '8', [['4', '4 batang'], ['8', '8 batang'], ['12', '12 batang']]), num('bd', 'Diameter pokok', 16, 12, 25, 1), num('md', 'Diameter tulangan footplat', 12, 10, 19, 1), num('mp', 'Jarak tulangan footplat', 150, 100, 250, 10)]),
] };

function generate(p) {
  const b = new Builder(), { fw, ft, cs, ch } = p, sw = Math.min(p.sw, cs), F = fw / 2, C = cs / 2, top = ft + ch;
  b.box('Footplat', 'Beton', 'beton', [-F, F], [0, ft], [-F, F]);
  b.box('Kolom pedestal', 'Beton', 'beton', [-C, C], [ft, top], [-C, C]);
  if (p.sloof) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const a = C, c = C + SL, y = [top - p.sh, top];
    b.box('Sloof', 'Beton', 'beton', sx ? (sx > 0 ? [a, c] : [-c, -a]) : [-sw / 2, sw / 2], y, sz ? (sz > 0 ? [a, c] : [-c, -a]) : [-sw / 2, sw / 2]);
  }
  if (p.rebar) {
    const n = +p.nb, r = C - COVER - p.bd / 2, pts = [];
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pts.push([x * r, z * r]);
    if (n >= 8) pts.push([0, -r], [0, r], [-r, 0], [r, 0]);
    if (n >= 12) pts.push([-r / 3, -r], [r / 3, -r], [-r / 3, r], [r / 3, r]);
    for (const [x, z] of pts.slice(0, n)) b.cyl('Tulangan pokok', 'Tulangan', 'besi', p.bd, [COVER, top - COVER], x, z);
    const m = Math.max(2, Math.floor((fw - 2 * COVER) / p.mp)), L = fw - 2 * COVER, y1 = COVER + p.md / 2, y2 = COVER + p.md * 1.5;
    for (let i = 0; i <= m; i++) {
      const t = -F + COVER + (L * i) / m;
      b.cyl('Tulangan footplat arah x', 'Tulangan', 'besi', p.md, [-L / 2, L / 2], 0, t, [0, 0, 90]).pos[1] = y1;
      b.cyl('Tulangan footplat arah z', 'Tulangan', 'besi', p.md, [-L / 2, L / 2], t, 0, [90, 0, 0]).pos[1] = y2;
    }
  }
  return b.parts;
}

export default {
  id: 'ics-pondasi', layer: 'S-FOUND', name: 'ICS-Pondasi', code: 'PDS', phase: 'F7', description: 'Footplat, kolom pedestal, sloof, dan tulangan: volume beton dan panjang besi.',
  icon: '<path d="M8 3h8v9H8zM3 12h18v4H3zM8 16v5M16 16v5"/>',
  schema,
  presets: [
    { name: 'Footplat 120 x 120', params: {} },
    { name: 'Footplat besar 200 x 200', params: { fw: 2000, ft: 400, cs: 400, nb: '12', bd: 19 } },
    { name: 'Footplat ringan tanpa sloof', params: { fw: 800, ft: 250, cs: 250, ch: 1000, sloof: false, nb: '4', bd: 12 } },
  ],
  generate,
  envelope: (p) => { const x = Math.max(p.fw / 2, p.sloof ? p.cs / 2 + SL : 0); return { x: [-x, x], y: [0, p.ft + p.ch], z: [-x, x] }; },
  info(p) {
    const parts = generate(p), vol = parts.filter((q) => q.material === 'beton').reduce((s, q) => s + (q.w * q.h * q.d) / 1e9, 0);
    const len = parts.filter((q) => q.material === 'besi').reduce((s, q) => s + q.h / 1000, 0);
    return [{ label: 'Volume beton', value: `${vol.toFixed(3)} m³` }, { label: 'Panjang tulangan', value: `${len.toFixed(1)} m` }];
  },
};
