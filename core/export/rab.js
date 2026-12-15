import { mat } from '../schema/materials.js';
import { measure } from '../geometry/parts.js';
import { DEFAULT_PRICES } from '../schema/prices.js';

// Same row builder shape as Estimator Suite utils/rab.js (window.ICS.utils.createRab).
export function createRab() {
  const rows = [];
  let no = 0;
  const item = (uraian, satuan, volume, harga, opts = {}) => rows.push({ no: ++no, uraian, satuan, volume, harga, jumlah: opts.jumlah !== undefined ? opts.jumlah : volume * harga, tipe: opts.tipe || 'material', note: opts.note || null, ...(opts.extra || {}) });
  const total = () => rows.reduce((a, r) => a + r.jumlah, 0);
  return { item, rows, total };
}

// "ICS-RAB v2": rows follow rab.js ({no, uraian, satuan, volume, harga, jumlah, tipe, note}); hargaKey is a
// key of hargaDefault.js (null when the master price list has no match -> harga 0, fill in manually).
export function rabExport(mod, params, parts, { project = '', now = new Date().toISOString(), prices = DEFAULT_PRICES } = {}) {
  const by = new Map();
  for (const p of parts) {
    const o = by.get(p.material) || { m: mat(p.material), vol: 0, n: 0 };
    o.vol += measure(p).value;
    o.n += p.qty;
    by.set(p.material, o);
  }
  const rab = createRab();
  for (const [id, { m, vol, n }] of by) {
    const pr = m.price, key = pr && prices[pr.key] != null ? pr.key : null;
    const satuan = key ? pr.satuan : m.unit;
    let volume = key ? vol / (pr.per || 1) : vol;
    volume = satuan === 'unit' || satuan === 'set' || satuan === 'lembar' || satuan === 'dus' ? Math.ceil(volume - 1e-9) : +volume.toFixed(3);
    rab.item(`${mod.name}: ${m.label}`, satuan, volume, key ? prices[key] : 0, {
      note: key ? pr.note || null : 'harga belum ada di master harga, isi manual',
      extra: { kode: `${mod.code}.${m.code}`, hargaKey: key, material: id, jumlah_part: n },
    });
  }
  return { format: 'ICS-RAB', version: 2, generator: { app: 'ICS Studio', module: mod.name, moduleCode: mod.code }, project, createdAt: now, params, rows: rab.rows, totalMaterial: rab.total(), totalUpah: 0, total: rab.total() };
}
