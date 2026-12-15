# Riset repositori referensi

Dikloning dangkal ke `research/` (tidak di-commit). Hanya survei tingkat tinggi (README, manifest, lisensi). Tidak ada kode yang disalin atau ditiru.

| Repo | Lisensi | Stack | Catatan untuk ICS Studio |
|---|---|---|---|
| RajwanYair/WoodworkingShop | MIT | React, zustand, i18next, @react-pdf, Playwright | Cut-list optimizer. Referensi konsep: daftar potong + penataan lembar. |
| pelletier197/Panelizer | MIT | React, @react-three/fiber, three, zustand | Desainer kabinet/plywood. Referensi konsep: panel -> cut list. |
| laanlabs/openPlan3D | MIT | three, jsPDF, dxf-writer | Denah 2D ke 3D. Referensi konsep untuk ICS-Ruang. |
| xiangechen/chili3d | **AGPL-3.0** | CAD berbasis OCC (C++/WASM) | Terlalu berat dan AGPL: tidak diintegrasikan, tidak ditiru. |
| MeWeGo/floorplanner | **PolyForm Noncommercial 1.0.0** | JS polos | Non-komersial: tidak diintegrasikan, tidak ditiru. |
| mrdoob/three.js | MIT | - | Dipakai sebagai dependensi (npm `three`). |
| microsoft/playwright | Apache-2.0 | - | Dipakai untuk smoke test. |
| SheetJS/sheetjs | Apache-2.0 | - | Dipakai (`xlsx` 0.18.5, hanya menulis berkas). |

Keputusan: semua kode ICS Studio ditulis sendiri. Algoritma umum (convex hull, bin packing, rumus tangga) bersifat domain publik dan ditulis ulang dari definisi, bukan dari repo di atas.

## Repo referensi tambahan dari pemilik
- `ryofficeics-pixel/ics-estimator-suite` (milik pemilik): dibaca HANDOFF.md, utils/rab.js, data/hargaDefault.js untuk format baris RAB dan kunci harga; pola `window.ICS` diikuti.
- `ryofficeics-pixel/Cad-everything-` (proyek orang lain): tidak dikloning dan tidak dibaca, demi clean-room. Tangkapan layar "Atur*" tidak ditiru (nama, ikon, tata letak).
