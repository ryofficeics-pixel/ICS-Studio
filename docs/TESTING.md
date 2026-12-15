# Hasil tes (dijalankan nyata di sesi pembuatan)

- `npm test`: 82 tes, 82 lulus, 0 gagal (~1,6 s). Kontrak tiap modul (skema, preset, part valid, dalam envelope, tanpa overlap pada default/min/max/preset/40 acak, schedule = part, RAB, deterministik) + tes spesifik modul + nesting, XLSX, PDF, RAB.
- `npm run build`: 17 modul + hub; ~1,7 MB per modul; `dist/` ~31 MB.
- `npm run smoke` (Chromium headless, `file://`, SwiftShader WebGL): SMOKE OK untuk hub (kartu = modul, tautan valid) dan 17 modul: 0 galat konsol, 0 permintaan jaringan, poligon 2D = part = qty schedule = mesh 3D, perubahan parameter memperbarui semuanya, Undo, ekspor CSV/XLSX/SVG/RAB/PDF/GLB valid.
- Performa: ICS-Atap maksimum (limas, 575 part) 12 ms.
- Tidak diuji: k6 (tanpa backend), peramban selain Chromium, sentuh/ponsel, cetak fisik.
