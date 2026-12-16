// Material catalog. price = key in Estimator Suite DEFAULT_PRICES; per = measure units per priced unit.
// Material catalog. kind decides how a part is measured for schedule/RAB:
// sheet -> m2 (two largest dims), solid -> m3, linear -> m (longest dim), piece -> unit.
export const MATERIALS = {
  mdf: { label: 'MDF 18 mm', color: '#d8c3a0', kind: 'sheet', unit: 'm2', code: 'MDF', price: { key: 'triplek', satuan: 'lembar', per: 2.9768, note: 'MDF/multipleks dihargai sebagai triplek 122x244 (perkiraan)' } },
  multipleks: { label: 'Multipleks', color: '#c9a56b', kind: 'sheet', unit: 'm2', code: 'MPX', price: { key: 'triplek', satuan: 'lembar', per: 2.9768 } },
  hpl: { label: 'HPL', color: '#f1ede4', kind: 'sheet', unit: 'm2', code: 'HPL', price: { key: 'triplek', satuan: 'lembar', per: 2.9768, note: 'HPL dihargai sebagai triplek (perkiraan); tambah harga HPL manual' } },
  kayu: { label: 'Kayu solid', color: '#a8743f', kind: 'solid', unit: 'm3', code: 'KAYU' },
  rangka: { label: 'Rangka kayu (kaso)', color: '#c49a62', kind: 'linear', unit: 'm', code: 'RGK', price: { key: 'kasoKonstruksi', satuan: 'm' } },
  usuk: { label: 'Usuk 4/6', color: '#b98a54', kind: 'linear', unit: 'm', code: 'USK', price: { key: 'usuk', satuan: 'm' } },
  reng: { label: 'Reng kayu', color: '#d0a76f', kind: 'linear', unit: 'm', code: 'RNG', price: { key: 'rengKayu', satuan: 'm' } },
  'kusen-kayu': { label: 'Kusen kayu', color: '#9a6b3c', kind: 'linear', unit: 'm', code: 'KSK', price: { key: 'kusenKayu', satuan: 'm' } },
  'kusen-alu': { label: 'Kusen aluminium', color: '#aab4be', kind: 'linear', unit: 'm', code: 'KSA', price: { key: 'kusenAluminium', satuan: 'm' } },
  gypsum: { label: 'Gypsum board 9 mm', color: '#efece4', kind: 'sheet', unit: 'm2', code: 'GYP' },
  beton: { label: 'Beton', color: '#9da1a6', kind: 'solid', unit: 'm3', code: 'BTN' },
  dinding: { label: 'Dinding bata plester', color: '#e8e2d8', kind: 'sheet', unit: 'm2', code: 'DND' },
  besi: { label: 'Besi hollow', color: '#5d6770', kind: 'linear', unit: 'm', code: 'BESI', price: { key: 'bajaProfilPerKg', satuan: 'kg', per: 0.4167, note: 'asumsi hollow 40x40x2 = 2,4 kg/m' } },
  bajaringan: { label: 'Baja ringan', color: '#8b97a3', kind: 'linear', unit: 'm', code: 'BJR', price: { key: 'bajaRinganPerM', satuan: 'm' } },
  logam: { label: 'Stainless / logam', color: '#b8c0c8', kind: 'linear', unit: 'm', code: 'LGM' },
  kaca: { label: 'Kaca', color: '#9fd0e0', kind: 'sheet', unit: 'm2', code: 'KACA', alpha: 0.35, price: { key: 'kaca', satuan: 'm²' } },
  kain: { label: 'Kain', color: '#8a9db5', kind: 'sheet', unit: 'm2', code: 'KAIN' },
  busa: { label: 'Busa / jok', color: '#7c8f7a', kind: 'solid', unit: 'm3', code: 'BUSA' },
  keramik: { label: 'Keramik / porselen', color: '#f4f6f7', kind: 'sheet', unit: 'm2', code: 'KRM' },
  batu: { label: 'Batu / solid surface', color: '#cfcac2', kind: 'solid', unit: 'm3', code: 'BATU' },
  genteng: { label: 'Penutup atap', color: '#b4543a', kind: 'sheet', unit: 'm2', code: 'GTG', price: { key: 'spandek', satuan: 'm²', note: 'penutup atap dihargai spandek (perkiraan)' } },
  lantai: { label: 'Lantai / alas', color: '#e5ddd0', kind: 'sheet', unit: 'm2', code: 'LTI', price: { key: 'keramik', satuan: 'dus', per: 1.44 } },
  hardware: { label: 'Hardware', color: '#2f3a44', kind: 'piece', unit: 'unit', code: 'HW', price: { key: 'aksesorisKusen', satuan: 'set', per: 4, note: 'hardware: 4 bagian dihitung 1 set aksesoris (perkiraan)' } },
  lampu: { label: 'Lampu / bohlam', color: '#ffe9a8', kind: 'piece', unit: 'unit', code: 'LMP', price: { key: 'lampu', satuan: 'unit' } },
  tulangan: { label: 'Besi tulangan', color: '#3f4851', kind: 'piece', unit: 'kg', code: 'TUL', price: { key: 'bajaProfilPerKg', satuan: 'kg', per: 1, note: 'harga besi profil dipakai sebagai perkiraan; isi harga besi beton per kg' } },
  wiremesh: { label: 'Wiremesh', color: '#6b7a86', kind: 'piece', unit: 'kg', code: 'WM', price: { key: 'bajaProfilPerKg', satuan: 'kg', per: 1, note: 'harga besi profil dipakai sebagai perkiraan; isi harga wiremesh' } },
  default: { label: 'Lainnya', color: '#bbbbbb', kind: 'solid', unit: 'm3', code: 'LAIN' },
};
export const mat = (id) => MATERIALS[id] || MATERIALS.default;
