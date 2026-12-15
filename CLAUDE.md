# CLAUDE.md: ICS Studio

## Tujuan
Suite konfigurator parametrik arsitektur/interior berbasis browser. Tiap modul: parameter -> `generate(params)` -> `parts[]` -> 3D + elevasi 2D + schedule/cut list -> ekspor. Satuan mm. Kode dan komentar English, UI Bahasa Indonesia.

## Stack
Node 22 (ESM), Three.js (viewport, OrbitControls, GLTFExporter), SheetJS `xlsx` (XLSX), jsPDF + autotable (PDF), esbuild (bundel IIFE), Playwright (smoke). Tanpa framework. Output `dist/<id>/index.html` satu berkas, offline, jalan dari `file://`.

## Arsitektur
- `core/schema` params, materials (katalog + kunci harga Estimator), prices
- `core/geometry` part model, Builder, bounds, overlap
- `core/engine` `evaluate(mod, params)`: satu-satunya jalur params -> parts -> schedule
- `core/viewport` Three.js; `core/elevation` SVG 2D; `core/schedule` cut list, CSV, nesting; `core/export` GLB, PDF, RAB; `core/state` undo/redo + localStorage; `core/ui` app, panel, css
- `modules/<ics-*>/index.js`: `{id,name,code,schema,presets,generate,envelope}`; `modules/registry.js` daftar modul; `modules/_lib` helper bersama
- `hub/index.html` templat peluncur; `build.mjs` -> `dist/`
- part = `{id,name,group,w,h,d,pos,rot,material,qty,shape?}`; pos = titik tengah, x kanan, y atas, z depan; rot derajat XYZ.

## Aturan clean-room (wajib)
Jangan salin atau tiru kode, ikon, nama, tata letak aplikasi lain. Tanpa nama "Atur*". Modul bernama `ICS-<Nama>`. Ikon SVG, warna, UI dibuat sendiri. Repo di `research/` hanya dibaca untuk survei tingkat tinggi, tidak di-commit, tidak disalin. Lisensi AGPL/GPL/NC (chili3d, floorplanner) tidak boleh diintegrasikan.
Repo milik pemilik (`ics-estimator-suite`) boleh dijadikan acuan format: baris RAB mengikuti `utils/rab.js`, kunci harga mengikuti `data/hargaDefault.js`.

## Build / test
```
npm install
npm test            # unit (node:test): kontrak semua modul + core
npm run build       # dist/<id>/index.html + dist/hub
npm run smoke       # Playwright headless atas dist via file://
```
Modul baru: file `modules/ics-x/index.js`, daftarkan di `registry.js`, test generik otomatis berjalan. Tes gagal: perbaiki dulu, jangan lanjut.

## Git
Branch `feat/ics-studio`, satu commit per modul, update PROGRESS.md tiap commit. Jangan push/merge ke main.
