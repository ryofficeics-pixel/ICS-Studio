import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group } from '../../core/schema/params.js';

const schema = { groups: [
  group('dim', 'Dimensi', [
    sel('shape', 'Bentuk', 'rect', [['rect', 'Persegi panjang'], ['round', 'Bulat']]),
    num('l', 'Panjang / diameter', 1700, 900, 2000, 50), num('w', 'Lebar (persegi)', 800, 600, 1000, 50), num('h', 'Tinggi', 560, 400, 650, 10), num('t', 'Tebal dinding', 50, 30, 80, 5), num('feet', 'Tinggi kaki', 40, 0, 100, 5)]),
  group('opt', 'Aksesori', [bool('apron', 'Panel apron depan', false), bool('faucet', 'Keran', true)]),
] };
const SEG = 16;

const wid = (p) => (p.shape === 'round' ? p.l : p.w);

export default {
  id: 'ics-tub', name: 'ICS-Tub', code: 'TUB', phase: 'F3', description: 'Bathtub: persegi atau bulat, apron, kaki, keran.',
  icon: '<path d="M3 11h18v3a5 5 0 01-5 5H8a5 5 0 01-5-5zM6 11V6a2 2 0 013-1M6 19v2M18 19v2"/>',
  schema,
  presets: [
    { name: 'Bathtub 170', params: {} },
    { name: 'Bathtub bulat', params: { shape: 'round', l: 1500 } },
    { name: 'Bathtub alcove', params: { l: 1500, w: 750, apron: true, feet: 0 } },
    { name: 'Bathtub kecil', params: { l: 1100, w: 700, h: 450, t: 40 } },
  ],
  generate(p) {
    const b = new Builder(), { l: L, h: H, t, feet: f } = p, W = wid(p);
    if (p.shape === 'round') {
      const R = L / 2, rc = R * Math.cos(Math.PI / SEG) - t / 2, seg = 2 * (rc + t / 2) * Math.tan(Math.PI / SEG);
      b.cyl('Dasar', 'Badan', 'keramik', L, [f, f + t]);
      for (let i = 0; i < SEG; i++) {
        const a = (i / SEG) * 2 * Math.PI;
        b.rot('Dinding', 'Badan', 'keramik', seg, H - f - t, t, [rc * Math.sin(a), f + t + (H - f - t) / 2, rc * Math.cos(a)], [0, (a * 180) / Math.PI, 0]);
      }
    } else {
      b.box('Dasar', 'Badan', 'keramik', [-L / 2, L / 2], [f, f + t], [-W / 2, W / 2]);
      for (const s of [-1, 1]) {
        b.box('Dinding panjang', 'Badan', 'keramik', [-L / 2 + t, L / 2 - t], [f + t, H], s < 0 ? [-W / 2, -W / 2 + t] : [W / 2 - t, W / 2]);
        b.box('Dinding ujung', 'Badan', 'keramik', s < 0 ? [-L / 2, -L / 2 + t] : [L / 2 - t, L / 2], [f + t, H], [-W / 2, W / 2]);
      }
      if (p.apron) b.box('Apron', 'Apron', 'multipleks', [-L / 2, L / 2], [0, Math.max(f, 1)], [W / 2, W / 2 + 18]);
    }
    if (f > 0 && p.shape === 'rect') for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('Kaki', 'Kaki', 'hardware', [sx * (L / 2 - 80) - 20, sx * (L / 2 - 80) + 20], [0, f], [sz * (W / 2 - 80) - 20, sz * (W / 2 - 80) + 20]);
    if (p.faucet) {
      const rc = (L / 2) * Math.cos(Math.PI / SEG) - t / 2, zk = p.shape === 'round' ? [-rc - 20, -rc + 20] : [-20, 20], xk = p.shape === 'round' ? [-20, 20] : [L / 2 - t / 2 - Math.min(20, t / 2), L / 2 - t / 2 + Math.min(20, t / 2)];
      b.box('Keran', 'Keran', 'hardware', xk, [H, H + 180], zk);
    }
    return b.parts;
  },
  envelope(p) {
    const W = wid(p), ap = p.apron && p.shape === 'rect' ? 18 : 0;
    return { x: [-p.l / 2, p.l / 2], y: [0, p.h + (p.faucet ? 180 : 0)], z: [-W / 2, W / 2 + ap] };
  },
};
