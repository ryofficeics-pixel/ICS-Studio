import { Builder, findOverlaps } from '../../core/geometry/parts.js';
import { num, sel, bool, group, defaults } from '../../core/schema/params.js';
import { placeInRoom } from '../_lib/compose.js';
import { PLACEABLE } from '../placeable.js';

const T = 100, SLOTS = 6;
const kinds = [['none', 'Kosong'], ...PLACEABLE.map((m) => [m.id, m.name])];
const preset = [['ics-tidur', 0, -900, 0], ['ics-simpan', -1500, 1200, 90], ['ics-meja', 1200, 1200, 0]];
const slotGroups = Array.from({ length: SLOTS }, (_, i) => {
  const [k, x, z, r] = preset[i] || ['none', 0, 0, 0];
  return group(`s${i}`, `Item ${i + 1}`, [
    sel(`k${i}`, 'Modul', k, kinds), num(`x${i}`, 'Posisi X', x, -6000, 6000, 50), num(`z${i}`, 'Posisi Z', z, -6000, 6000, 50),
    sel(`r${i}`, 'Putar', r, [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°']])], i < 3);
});
const schema = { groups: [
  group('room', 'Ruang', [num('w', 'Lebar ruang (dalam)', 5000, 2000, 12000, 100), num('d', 'Panjang ruang (dalam)', 4500, 2000, 12000, 100), num('h', 'Tinggi dinding', 2800, 2400, 4500, 100), bool('walls', 'Tampilkan dinding', true)]),
  ...slotGroups,
] };

function build(p) {
  const b = new Builder(), room = { w: p.w, d: p.d }, skipped = [];
  if (p.walls) {
    b.box('Dinding', 'Dinding', 'dinding', [-p.w / 2 - T, p.w / 2 + T], [0, p.h], [-p.d / 2 - T, -p.d / 2]);
    b.box('Dinding', 'Dinding', 'dinding', [-p.w / 2 - T, p.w / 2 + T], [0, p.h], [p.d / 2, p.d / 2 + T]);
    for (const s of [-1, 1]) b.box('Dinding', 'Dinding', 'dinding', s < 0 ? [-p.w / 2 - T, -p.w / 2] : [p.w / 2, p.w / 2 + T], [0, p.h], [-p.d / 2, p.d / 2]);
  }
  b.box('Lantai', 'Lantai', 'lantai', [-p.w / 2 - T, p.w / 2 + T], [-100, 0], [-p.d / 2 - T, p.d / 2 + T]);
  for (let i = 0; i < SLOTS; i++) {
    const m = PLACEABLE.find((q) => q.id === p[`k${i}`]);
    if (!m) continue;
    if (!placeInRoom(b, m, defaults(m.schema), `Item ${i + 1} ${m.name}`, p[`x${i}`], p[`z${i}`], Number(p[`r${i}`]), room)) skipped.push(`Item ${i + 1}`);
  }
  return { parts: b.parts, skipped };
}

// Items from different slots may touch or overlap by user choice; overlaps inside one item are bugs.
const slotOf = (id) => id.split('.')[0];

export default {
  id: 'ics-ruang', name: 'ICS-Ruang', code: 'RNG', phase: 'F5', description: 'Denah ruang 2D dengan penempatan modul lain.',
  icon: '<rect x="3" y="3" width="18" height="18"/><path d="M3 12h7M14 12h7M12 3v6M12 15v6"/>',
  schema, defaultView: 'top', viewDir3d: [0.4, 1.7, 0.9],
  presets: [
    { name: 'Kamar dengan lemari dan meja', params: {} },
    { name: 'Ruang kosong', params: { k0: 'none', k1: 'none', k2: 'none' } },
    { name: 'Dapur dan island', params: { w: 6000, d: 4500, k0: 'ics-dapur', x0: 0, z0: -1500, r0: 0, k1: 'ics-island', x1: 0, z1: 800, r1: 0, k2: 'none' } },
    { name: 'Kamar mandi', params: { w: 2400, d: 2800, k0: 'ics-tub', x0: 0, z0: -900, r0: 0, k1: 'ics-vanity', x1: 0, z1: 900, r1: 0, k2: 'none' } },
  ],
  generate: (p) => build(p).parts,
  overlapOk: (a, b) => slotOf(a) !== slotOf(b),
  envelope: (p) => ({ x: [-p.w / 2 - T, p.w / 2 + T], y: [-100, 6000], z: [-p.d / 2 - T, p.d / 2 + T] }),
  info(p) {
    const { parts, skipped } = build(p), items = parts.filter((q) => /^Item /.test(q.id));
    const clash = new Set(findOverlaps(items, 20).filter(([a, c]) => slotOf(a) !== slotOf(c)).map(([a, c]) => [slotOf(a), slotOf(c)].sort().join('|')));
    return [
      { label: 'Luas ruang', value: `${((p.w * p.d) / 1e6).toFixed(1)} m²` },
      { label: 'Item ditempatkan', value: String(new Set(items.map((q) => q.id.split('.')[0])).size) },
      { label: 'Tidak muat di ruang', value: skipped.length ? skipped.join(', ') : 'tidak ada', ok: skipped.length === 0 },
      { label: 'Item bertabrakan', value: String(clash.size), ok: clash.size === 0 },
    ];
  },
};
