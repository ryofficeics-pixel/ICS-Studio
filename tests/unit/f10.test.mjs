import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitize } from '../../core/schema/params.js';
import { bounds } from '../../core/geometry/parts.js';
import lemari from '../../modules/ics-lemari/index.js';
import sepatu from '../../modules/ics-sepatu/index.js';
import gazebo from '../../modules/ics-gazebo/index.js';
import pergola from '../../modules/ics-pergola/index.js';
import jemuran from '../../modules/ics-jemuran/index.js';
import roster from '../../modules/ics-roster/index.js';
import lamella from '../../modules/ics-lamella/index.js';
import resepsionis from '../../modules/ics-resepsionis/index.js';
import counter from '../../modules/ics-counter/index.js';
import bangku from '../../modules/ics-bangku/index.js';
import panggung from '../../modules/ics-panggung/index.js';
import signage from '../../modules/ics-signage/index.js';
import etalase from '../../modules/ics-etalase/index.js';
import ramp from '../../modules/ics-ramp/index.js';
import posjaga from '../../modules/ics-posjaga/index.js';
import planter from '../../modules/ics-planter/index.js';

const G = (m, o = {}) => m.generate(sanitize(m.schema, o));
const cnt = (parts, name) => parts.filter((q) => q.name === name).length;

test('Lemari: doors, drawers, shelves and rail follow the parameters', () => {
  const a = G(lemari);
  assert.deepEqual([cnt(a, 'Pintu'), cnt(a, 'Laci'), cnt(a, 'Rak'), cnt(a, 'Batang gantung')], [3, 2, 2, 1]);
  const b = G(lemari, { n: 6, nl: 0, ns: 0, rail: false });
  assert.deepEqual([cnt(b, 'Pintu'), cnt(b, 'Laci'), cnt(b, 'Rak'), cnt(b, 'Batang gantung')], [6, 0, 0, 0]);
});
test('Sepatu: tiers give nt-1 inner shelves; seat adds a cushion on top', () => {
  assert.equal(cnt(G(sepatu), 'Rak sepatu'), 2);
  assert.equal(cnt(G(sepatu, { nt: 8 }), 'Rak sepatu'), 7);
  assert.equal(cnt(G(sepatu, { doors: false }), 'Pintu'), 0);
  assert.equal(cnt(G(sepatu, { seat: true }), 'Jok'), 1);
});
test('Gazebo: 4 posts, 4 hips, 4 roof planes; peak = H + rh + finial', () => {
  const a = G(gazebo);
  assert.deepEqual([cnt(a, 'Tiang'), cnt(a, 'Rusuk hip'), cnt(a, 'Penutup atap z') + cnt(a, 'Penutup atap x')], [4, 4, 4]);
  assert.equal(cnt(G(gazebo, { bench: false }), 'Dudukan samping'), 0);
  assert.ok(Math.abs(bounds(a).max[1] - (2400 + 900 + 250)) < 60);
});
test('Pergola: rafter count = floor(W/sp)+1, posts = 2 x (bays+1), cover option', () => {
  const a = G(pergola);
  assert.equal(cnt(a, 'Usuk'), Math.floor(4000 / 400) + 1);
  assert.equal(cnt(a, 'Tiang'), 4);
  assert.equal(cnt(G(pergola, { bays: 3 }), 'Tiang'), 8);
  assert.equal(cnt(G(pergola, { cover: 'kaca' }), 'Penutup kaca'), 1);
  assert.equal(cnt(a, 'Penutup kaca'), 0);
});
test('Jemuran: middle frame appears above 2.4 m; rails follow nr', () => {
  assert.equal(cnt(G(jemuran), 'Tiang'), 4);
  assert.equal(cnt(G(jemuran, { W: 4000 }), 'Tiang'), 6);
  assert.equal(cnt(G(jemuran, { nr: 7 }), 'Batang jemur'), 7);
});
test('Roster: 13 rows of ribs, verticals 11 x 12 straight and 6x11 + 6x12 staggered', () => {
  const a = G(roster), s = G(roster, { pat: 'selang' });
  assert.equal(cnt(a, 'Rusuk horizontal'), 13);
  assert.equal(cnt(a, 'Rusuk vertikal'), 11 * 12);
  assert.equal(cnt(s, 'Rusuk vertikal'), 6 * 11 + 6 * 12);
  const bb = bounds(a);
  assert.ok(Math.abs(bb.max[1] - bb.min[1] - 2400) < 1 && Math.abs(bb.max[0] - bb.min[0] - 2400) < 1);
});
test('Lamella: slat count = floor((span+gap)/(sw+gap)); horizontal uses height', () => {
  assert.equal(cnt(G(lamella), 'Lamel'), Math.floor((2400 + 30) / 70));
  assert.equal(cnt(G(lamella, { dir: 'h' }), 'Lamel'), Math.floor((2700 + 30) / 70));
  assert.equal(cnt(G(lamella, { back: false }), 'Papan dasar'), 0);
  const used = G(lamella).filter((q) => q.name === 'Lamel'), bb = bounds(used);
  assert.ok(bb.max[0] - bb.min[0] <= 2400);
});
test('Resepsionis: pedestal adds 3 drawer fronts; counter and desk heights', () => {
  const a = G(resepsionis);
  assert.equal(cnt(a, 'Muka laci'), 3);
  assert.equal(cnt(G(resepsionis, { ped: false }), 'Muka laci'), 0);
  assert.equal(a.find((q) => q.name === 'Meja tamu').pos[1] + a.find((q) => q.name === 'Meja tamu').h / 2, 1100);
  assert.equal(a.find((q) => q.name === 'Meja kerja').pos[1] + a.find((q) => q.name === 'Meja kerja').h / 2, 750);
});
test('Counter: stools = n, lamella front = floor(W/60) strips', () => {
  assert.equal(cnt(G(counter), 'Dudukan bangku'), 4);
  assert.equal(cnt(G(counter, { n: 0 }), 'Dudukan bangku'), 0);
  assert.equal(cnt(G(counter, { fs: 'lamel' }), 'Lamel depan'), 50);
});
test('Bangku: seat slats from depth, back boards = nb and top = SH + BA', () => {
  const a = G(bangku);
  assert.equal(cnt(a, 'Papan dudukan'), Math.floor((500 - 40 + 15) / 75));
  assert.equal(cnt(a, 'Papan sandaran'), 4);
  assert.ok(Math.abs(bounds(a).max[1] - (450 + 400)) < 1);
});
test('Panggung: legs on a grid, steps = ns-1 with descending heights', () => {
  const a = G(panggung), st = a.filter((q) => q.name === 'Anak tangga');
  assert.equal(cnt(a, 'Kaki'), 6 * 4);
  assert.equal(st.length, 3);
  assert.deepEqual(st.map((q) => Math.round(q.h)), [600, 400, 200]);
});
test('Signage: sign height clamped to H-800; lights and poles follow the parameters', () => {
  const a = G(signage, { H: 2000, bh: 3000 }), face = a.find((q) => q.name === 'Muka papan');
  assert.equal(Math.round(face.h), 1200 - 100);
  assert.equal(cnt(G(signage, { np: 2, spot: 3 }), 'Tiang'), 2);
  assert.equal(cnt(G(signage, { np: 2, spot: 3 }), 'Lampu sorot'), 3);
  assert.equal(cnt(G(signage, { spot: 0 }), 'Lampu sorot'), 0);
});
test('Etalase: glass shelves = nt, shelves evenly spaced between base and top', () => {
  const a = G(etalase, { nt: 3 }), ys = a.filter((q) => q.name === 'Rak kaca').map((q) => q.pos[1]).sort((x, y) => x - y);
  assert.equal(ys.length, 3);
  assert.ok(Math.abs(ys[1] - ys[0] - (ys[2] - ys[1])) < 0.01);
  assert.ok(ys[0] > 300 && ys[2] < 992);
});
test('Ramp: horizontal length = rise x ratio; slab tilt = atan(1/ratio); posts per side', () => {
  const a = G(ramp), slab = a.find((q) => q.name === 'Pelat ramp');
  assert.ok(Math.abs(slab.rot[2] - (Math.atan(1 / 12) * 180) / Math.PI) < 1e-6);
  assert.equal(cnt(a, 'Tiang railing'), 2 * (Math.ceil(7200 / 1200) + 1));
  assert.equal(ramp.info(sanitize(ramp.schema, {}))[0].value, '7200 mm');
  assert.ok(Math.abs(slab.w - Math.hypot(7200, 600)) < 0.01);
  const l = G(ramp, { ratio: '8' }).find((q) => q.name === 'Pelat ramp');
  assert.ok(Math.abs(l.w - Math.hypot(4800, 600)) < 0.01);
});
test('Pos jaga: wall segments around openings, glass panes only with windows', () => {
  const a = G(posjaga), n = G(posjaga, { win: false });
  assert.equal(cnt(a, 'Kaca jendela'), 3);
  assert.equal(cnt(n, 'Kaca jendela'), 0);
  assert.equal(cnt(a, 'Dinding'), 3 + 4 + 8);
  assert.equal(cnt(n, 'Dinding'), 3 + 1 + 2);
  assert.equal(cnt(a, 'Daun pintu'), 1);
});
test('Planter: each tier has its own front wall and soil; trellis only when asked', () => {
  const a = G(planter, { nt: 3, D: 1200 });
  assert.equal(cnt(a, 'Dinding depan'), 3);
  assert.equal(cnt(a, 'Tanah'), 3);
  assert.equal(cnt(a, 'Tiang trellis'), 0);
  assert.equal(cnt(G(planter, { trel: true }), 'Tiang trellis'), 2);
  const hs = a.filter((q) => q.name === 'Dinding depan').map((q) => Math.round(q.h));
  assert.deepEqual(hs, [150, 300, 450]);
});

import { Builder } from '../../core/geometry/parts.js';
import { MODULES } from '../../modules/registry.js';
import { allParams, defaults } from '../../core/schema/params.js';

test('Builder.hinged: deg 0 is a plain box; 90 deg swings the centre around the hinge', () => {
  const b = new Builder(), flat = b.hinged('a', 'g', 'mdf', [0, 100], [0, 10], [0, 10], 0, 0, 0), bx = b.box('b', 'g', 'mdf', [0, 100], [0, 10], [0, 10]);
  assert.deepEqual([flat.pos, flat.rot, flat.w], [bx.pos, bx.rot, bx.w]);
  const h = b.hinged('c', 'g', 'mdf', [0, 100], [0, 10], [0, 10], 0, 0, 90);
  assert.deepEqual([h.pos, h.rot], [[5, 5, -50], [0, 90, 0]]);
});
test('Motion: each module that declares one sweeps a real numeric param and its parts change', () => {
  const movers = MODULES.filter((m) => m.motion);
  assert.deepEqual(movers.map((m) => m.id).sort(), ['ics-bukaan', 'ics-dapur', 'ics-garasi', 'ics-gorden', 'ics-island', 'ics-kamar', 'ics-lemari', 'ics-pagar', 'ics-posjaga', 'ics-resepsionis', 'ics-rolling', 'ics-sepatu', 'ics-septic', 'ics-simpan', 'ics-tandon', 'ics-tv', 'ics-vanity']);
  for (const m of movers) {
    const q = allParams(m.schema).find((x) => x.key === m.motion);
    assert.equal(q?.type, 'number', m.id);
    const at = (v) => JSON.stringify(m.generate(sanitize(m.schema, { ...defaults(m.schema), [m.motion]: v })).map((s) => [s.pos, s.rot]));
    assert.notEqual(at(q.min), at(q.max), m.id);
  }
});

import simpan from '../../modules/ics-simpan/index.js';
import pagar from '../../modules/ics-pagar/index.js';
test('Cabinet motion: drawers slide 0.7 x depth, leaves swing 1.1 deg per percent (left leaf negative, right positive)', () => {
  const d0 = G(simpan, { drawers: 2, doors: 'none' }).find((q) => q.name === 'Muka laci'), d1 = G(simpan, { drawers: 2, doors: 'none', open: 100 }).find((q) => q.name === 'Muka laci');
  const sideDepth = G(simpan, { drawers: 2, doors: 'none' }).find((q) => q.name === 'Sisi laci').d;
  assert.ok(Math.abs(d1.pos[2] - d0.pos[2] - 0.7 * sideDepth) < 0.02);
  const leaves = G(simpan, { open: 50 }).filter((q) => q.name === 'Pintu').map((q) => q.rot[1]);
  assert.deepEqual(leaves, [-55, 55, -55, 55]);
  assert.ok(G(simpan, { open: 0 }).filter((q) => q.name === 'Pintu').every((q) => q.rot[1] === 0));
});
test('Pagar: only the gate leaf swings, outward (+z), posts and fence stay put', () => {
  const a = G(pagar), b = G(pagar, { open: 60 }), gate = (ps) => ps.filter((q) => q.group === 'Gerbang');
  assert.ok(gate(b).every((q) => Math.abs(q.rot[1] + 66) < 0.01));
  assert.ok(Math.max(...gate(b).map((q) => q.pos[2])) > 3000);
  const rest = (ps) => JSON.stringify(ps.filter((q) => q.group !== 'Gerbang'));
  assert.equal(rest(a), rest(b));
});
