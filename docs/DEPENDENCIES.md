# Laporan dependensi

| Paket | Versi | Lisensi | Fungsi | Catatan |
|---|---|---|---|---|
| three | 0.187.0 | MIT | viewport, OrbitControls, GLTFExporter | di-bundel |
| xlsx (SheetJS) | 0.18.5 | Apache-2.0 | tulis XLSX | advisori npm (prototype pollution, ReDoS) saat membaca berkas tak tepercaya; tanpa perbaikan di npm; hanya menulis |
| jspdf | 4.2.1 | MIT | PDF | di-bundel |
| jspdf-autotable | 5.0.9 | MIT | tabel PDF | di-bundel |
| esbuild | 0.28.2 | MIT | bundel IIFE | dev |
| playwright | pra-pasang di lingkungan | Apache-2.0 | smoke test | tidak ada di package.json |

Perintah: `npm install three xlsx jspdf jspdf-autotable esbuild`.
`npm audit`: 1 high (xlsx, tanpa perbaikan).

Tidak dipasang: framework UI, pustaka CSG/geometri, pustaka nesting (heuristik sendiri).
Output `dist/*/index.html`: IIFE, tanpa ES module dan CDN; jalan dari `file://` offline. Kekurangan: ~1,7 MB per modul.
