# ICS Studio

Suite konfigurator parametrik arsitektur dan interior di browser (clean-room). Tiap modul: **parameter → generator → `parts[]` → 3D + elevasi 2D → schedule/cut list → ekspor**. Semua keluaran dihitung dari `parts[]` yang sama.

23 modul: ICS-Simpan, Bukaan, Wall, Tidur, Duduk, Meja, Vanity, Dapur, Island, Tub, Atap, Naik, Gorden, Pendant, Kamar, Ruang, Plafon, Lantai, Pagar, Kanopi, Partisi, TV, UI. Peluncur: `dist/hub/index.html`.

## Cara pakai
```
npm install
npm run build    # dist/<modul>/index.html (satu berkas, offline) + dist/hub/index.html
npm test         # unit test (node:test)
npm run production  # test + build
npm run smoke    # Playwright headless atas dist via file:// (butuh Playwright)
```
Buka `dist/hub/index.html` langsung (`file://`). Tanpa CDN dan tanpa permintaan jaringan; Three.js, SheetJS, jsPDF di-bundel ke tiap berkas (~1,7 MB per modul).

Per modul: panel properti dari skema, preset, Undo/Redo, Simpan di perangkat (nama bebas, tersimpan di localStorage browser masing-masing; tidak dikirim ke server), Simpan/Muat berkas JSON (di menu Ekspor), tab 3D (orbit, grid, dimensi, Fit, Reset, explode, layer, isolasi), Elevasi 2D (depan, samping, atas), Schedule (dimensi, qty, material, m², m³, estimasi lembar), menu Ekspor.

## Ekspor
| Menu | Berkas |
|---|---|
| 3D | GLB (meter) |
| SketchUp | OBJ (mm, sumbu Z ke atas; di dialog impor pilih satuan Milimeter) |
| AutoCAD | DXF R12 3D (3DFACE per layer = grup bagian, mm); DXF 2D garis tampak (siluet bagian per layer, tampak sesuai pilihan, mm) |
| 2D | SVG (lembar sesuai pilihan tampak) |
| Cetak / PDF | cetak browser; PDF vektor + schedule (tampak sesuai pilihan) |
| Schedule | CSV, XLSX |
| RAB | JSON "ICS-RAB v2" |

Pilihan **Tampak SVG / Cetak / PDF** (di menu Ekspor): ortogonal (depan, samping, atas), isometrik (yaw 45°, miring 35,264°), aksonometri (denah diputar 45°, tinggi vertikal skala penuh), atau semuanya. Tab Elevasi 2D juga punya tombol Isometrik dan Aksonometri.

### ICS-RAB v2
Baris mengikuti `utils/rab.js` Estimator Suite; `hargaKey` = kunci `data/hargaDefault.js`.
```json
{ "format": "ICS-RAB", "version": 2, "generator": {}, "project": "", "createdAt": "",
  "params": {},
  "rows": [ { "no": 1, "uraian": "", "satuan": "lembar", "volume": 4, "harga": 0, "jumlah": 0,
              "tipe": "material", "note": null, "kode": "", "hargaKey": "triplek",
              "material": "mdf", "jumlah_part": 14 } ],
  "totalMaterial": 0, "totalUpah": 0, "total": 0 }
```
Material tanpa padanan: `hargaKey: null`, harga 0, `note` meminta isi manual. Pemetaan material → kunci harga: `core/schema/materials.js`. Harga bawaan: `core/schema/prices.js` (subset). Di halaman: `window.ICS.studio`.

## Penyimpanan lokal
- Otomatis: parameter terakhir tiap modul disimpan di browser.
- "Simpan di perangkat": desain bernama, daftar per modul, dibuka lewat "Buka dari perangkat…", dihapus lewat "Hapus".
- Data hanya ada di browser dan alamat situs (origin) yang sama; pengguna lain tidak melihatnya. Hapus data situs atau ganti browser/alamat = data hilang. Untuk cadangan atau pindah perangkat, pakai "Simpan ke berkas".
- Batas browser sekitar 5 MB per situs.

## Struktur
```
core/{schema,geometry,engine,viewport,elevation,schedule,export,state,ui}
modules/ics-*/index.js   modules/_lib   modules/registry.js
hub/index.html  build.mjs  tests/{unit,smoke.mjs}  docs/
```
Part: `{id,name,group,w,h,d,pos,rot,material,qty,shape?}`; mm; x kanan, y atas, z depan; `pos` = titik tengah; `rot` derajat XYZ.

## Menambah modul
1. `modules/ics-contoh/index.js` mengekspor `{id,name,code,phase,description,icon,schema,presets,generate(p),envelope(p)}`; opsional `info`, `defaultView`, `overlapOk`.
2. Daftarkan di `modules/registry.js`.
3. `npm test` otomatis menguji kontrak (skema, part valid, dalam envelope, tanpa overlap, schedule = part, RAB, deterministik, 40 varian acak). Lalu build + smoke.

## Keterbatasan
- Overlap hanya dicek untuk kotak berotasi kelipatan 90°; part miring dan silinder hanya dicek batas.
- OBJ/DXF: hanya geometri (tanpa warna/material; silinder = prisma 16 sisi); DXF 2D berupa siluet bagian (cembung, tanpa hidden-line), bukan garis tepi persis. Belum diuji impor di SketchUp/AutoCAD sungguhan.
- Isometrik/aksonometri: urutan gambar per bagian (painter), bukan penghilangan garis tersembunyi; tanpa garis dimensi.
- Nesting lembar: heuristik shelf, bukan optimal; hanya MDF/multipleks/HPL.
- Pemetaan harga sebagian perkiraan (MDF/HPL ≈ triplek, hardware per 4 part = 1 set, penutup atap ≈ spandek). Cek kolom `note`.
- ICS-Atap: pelana/limas kemiringan sama, tanpa dormer/talang. ICS-Kamar: tata letak tetap. ICS-Ruang: item dijepit di dalam ruang, tanpa penghindaran tabrakan otomatis.
- `xlsx` 0.18.5 punya advisori npm (membaca berkas tak tepercaya); hanya dipakai untuk menulis.
- Smoke test butuh Chromium dengan WebGL.

Lisensi dan riset: `docs/RESEARCH.md`, `docs/DEPENDENCIES.md`. Hasil tes: `docs/TESTING.md`.
