import { Builder } from '../../core/geometry/parts.js';
import { num, sel, bool, group, defaults, sanitize, openP } from '../../core/schema/params.js';
import { wallWithOpenings, placeOnWall } from '../_lib/compose.js';
import tidur from '../ics-tidur/index.js';
import simpan from '../ics-simpan/index.js';
import bukaan from '../ics-bukaan/index.js';

const schema = { groups: [
  group('room', 'Ruang', [num('w', 'Lebar ruang (dalam)', 3600, 3000, 6000, 100), num('d', 'Panjang ruang (dalam)', 4200, 3000, 6000, 100), num('h', 'Tinggi ruang', 2800, 2400, 3600, 100)]),
  group('bed', 'Tempat tidur', [sel('bed', 'Ukuran', 1600, [[900, 'Single 90'], [1200, 'Super single 120'], [1600, 'Queen 160'], [1800, 'King 180']]), num('hb', 'Tinggi headboard', 1100, 800, 1500, 50), bool('stand', 'Nakas dua sisi', true)]),
  group('wd', 'Lemari', [bool('wd', 'Lemari di dinding kiri', true), num('wdw', 'Lebar lemari', 1800, 900, 2400, 100), num('wdh', 'Tinggi lemari', 2200, 1800, 2600, 100)]),
  group('op', 'Bukaan', [bool('door', 'Pintu (dinding kanan)', true), bool('win', 'Jendela (dinding kanan)', true), openP('Buka pintu, jendela, lemari, nakas')], false),
] };
const T = 100, NS_W = 450, NS_D = 400, DOOR_OFF = 300;

function layout(p) {
  const room = { w: p.w, d: p.d }, bp = sanitize(tidur.schema, { ...defaults(tidur.schema), w: p.bed, hbH: p.hb, pillows: p.bed >= 1200 ? 2 : 1 });
  const bz = tidur.envelope(bp).z, bedD = bz[1] - bz[0], bedFront = -p.d / 2 + bedD;
  const bedHalf = p.bed / 2 + 40, nsOk = p.stand && p.w / 2 - bedHalf >= NS_W + 150;
  const avail = p.d / 2 - 100 - (bedFront + 100), wardW = Math.min(p.wdw, Math.floor(avail / 100) * 100);
  const wdOn = p.wd && wardW >= 800 && p.wdh <= p.h - 200;
  return { room, bp, nsOk, wdOn, wardW, wardZ: p.d / 2 - 100 - wardW / 2, dz: p.d / 2 - DOOR_OFF - 520, wz: -p.d / 2 + 200 + 670, bedHalf };
}
const dp = (p) => sanitize(bukaan.schema, { type: 'pintu', w: 900, h: 2100, fd: T, wall: false, fw: 70, angle: Math.round(p.open * 0.85) });
const wp = (p) => sanitize(bukaan.schema, { angle: Math.round(p.open * 0.85), type: 'jendela', w: 1200, h: 1200, sill: 900, fd: T, wall: false, fw: 70, leaves: 'double', infill: 'kaca', mx: 1, my: 1 });

export default {
  id: 'ics-kamar', name: 'ICS-Kamar', code: 'KMR', phase: 'F5', description: 'Kamar tidur dari modul lain: tempat tidur, nakas, lemari, pintu, jendela.',
  icon: '<path d="M3 20V6M21 20v-5M3 15h18M3 11h8a3 3 0 013 3v1M3 20h18"/>',
  schema, motion: 'open', viewDir3d: [0.4, 1.7, 0.9],
  presets: [
    { name: 'Kamar utama', params: { w: 4200, d: 4800, bed: 1800 } },
    { name: 'Kamar standar', params: {} },
    { name: 'Kamar anak', params: { w: 3000, d: 3600, bed: 900, wd: true, wdw: 1200, stand: false } },
    { name: 'Kamar kecil tanpa lemari', params: { w: 3000, d: 3000, bed: 1200, wd: false } },
  ],
  generate(p) {
    const b = new Builder(), L = layout(p), { w: W, d: D, h: H } = p;
    b.box('Lantai', 'Lantai', 'lantai', [-W / 2 - T, W / 2 + T], [-100, 0], [-D / 2 - T, D / 2]);
    const back = new Builder();
    wallWithOpenings(back, 'Dinding belakang', W + 2 * T, H, T);
    b.merge(back.parts, 'Dinding belakang', [0, 0, -D / 2 - T / 2], 0);
    const left = new Builder();
    wallWithOpenings(left, 'Dinding kiri', D, H, T);
    b.merge(left.parts, 'Dinding kiri', [-W / 2 - T / 2, 0, 0], 90);
    const ops = [];
    if (p.door) ops.push({ a: L.dz - 520, b: L.dz + 520, y0: 0, y1: 2170 });
    if (p.win) ops.push({ a: L.wz - 670, b: L.wz + 670, y0: 900, y1: 900 + 70 + 1200 + 70 });
    const right = new Builder();
    wallWithOpenings(right, 'Dinding kanan', D, H, T, ops);
    b.merge(right.parts, 'Dinding kanan', [W / 2 + T / 2, 0, 0], -90);
    placeOnWall(b, tidur, L.bp, 'Tidur', 'back', 0, L.room);
    if (L.nsOk) for (const s of [-1, 1]) placeOnWall(b, simpan, sanitize(simpan.schema, { w: NS_W, h: 500, d: NS_D, columns: 1, shelves: 0, drawers: 2, doors: 'none', plinth: 0, open: p.open }), s < 0 ? 'Nakas kiri' : 'Nakas kanan', 'back', s * (L.bedHalf + 10 + NS_W / 2), L.room);
    if (L.wdOn) placeOnWall(b, simpan, sanitize(simpan.schema, { w: L.wardW, h: p.wdh, d: 600, columns: Math.max(1, Math.round(L.wardW / 600)), shelves: 4, doors: 'double', open: p.open }), 'Lemari', 'left', L.wardZ, L.room);
    if (p.door) b.merge(bukaan.generate(dp(p)), 'Pintu', [W / 2 + T / 2, 0, L.dz], -90);
    if (p.win) b.merge(bukaan.generate(wp(p)), 'Jendela', [W / 2 + T / 2, 0, L.wz], -90);
    return b.parts;
  },
  envelope: (p) => ({ x: [-p.w / 2 - T - 1, p.w / 2 + T + 100], y: [-100, p.h], z: [-p.d / 2 - T, p.d / 2 + 1] }),
  info(p) {
    const L = layout(p);
    return [
      { label: 'Luas lantai', value: `${((p.w * p.d) / 1e6).toFixed(1)} m²` },
      { label: 'Nakas', value: L.nsOk ? 'ada' : 'tidak muat / nonaktif', ok: !p.stand || L.nsOk },
      { label: 'Lemari', value: L.wdOn ? `${L.wardW} mm` : 'tidak ditampilkan', ok: !p.wd || L.wdOn },
    ];
  },
};
