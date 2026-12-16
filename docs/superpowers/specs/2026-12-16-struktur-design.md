# ICS Studio: modul struktur beton + audit 2D (desain)

Status: menunggu persetujuan pemilik. Tanggal: 2026-12-16.

## Maksud
Pemilik ingin modul struktur (sloof, balok, kolom, ring balok, dak, kantilever, dst.) yang hasil utamanya schedule: pembesian (BBS), wiremesh, bendrat, bekisting. Tulangan harus mengikuti detailing standar (begel dengan kait 135°, tekukan, panjang lewatan, penyaluran) dan model harus adaptif: tebal dak naik berarti besi bertambah, bentang naik berarti balok membesar. Tampilan 2D harus berdimensi sangat rinci dan tanpa teks/garis saling tabrak.
Tujuan pemakaian: RAB dan pesanan besi akurat dari satu model, bukan pengganti hitungan insinyur.

## Tujuan
- Pustaka tulangan di inti: batang sebagai jalur tengah (polyline + radius tekuk), panjang potong eksak, berat, bentuk bengkokan.
- Modul adaptif: ukuran dan tulangan dihitung dari bentang, beban, mutu (pendekatan A).
- Tab "Schedule struktur": BBS, rekap besi per diameter (kg, batang 12 m, rencana potong), bendrat, wiremesh (lembar), bekisting (m2, lembar multipleks), volume beton.
- 2D: dimensi rantai berlapis, potongan melintang dengan notasi tulangan, penempatan label bebas tabrak, diuji otomatis.

## Bukan tujuan
- Bukan perhitungan struktur lengkap (gempa, kombinasi beban rinci, geser pons, lendutan jangka panjang, pondasi tanah). Keluaran berlabel "estimasi awal, bukan pengganti hitungan struktur".
- Bukan baja/kayu. Bukan pelat dua arah dengan balok tepi tak beraturan.

## Anti-tujuan
- Angka yang tampak pasti padahal asumsi tersembunyi. Setiap asumsi tampil di panel dan di ekspor.
- Garis/teks yang menimpa gambar atau satu sama lain di tampilan mana pun.

## Kendala
- Clean-room, tanpa dependensi baru, satuan mm, kode English, UI Indonesia (CLAUDE.md ICS-Studio).
- Model tetap `parts[]`; tulangan baru memakai `shape: 'bar'` dengan `path`. Modul lama tidak berubah perilakunya.
- Aturan yang dirujuk: SNI 2847:2019 (beton), SNI 1727:2020 (beban). Tiap konstanta diberi komentar pasal dan masuk tabel uji. Pemilik/insinyur memverifikasi tabel konstanta sebelum dipakai produksi.

## Pendekatan (dipilih A oleh pemilik)
- A (dipilih): ukuran dari rasio bentang; tulangan lentur/geser dihitung dari momen dan gaya geser sederhana lalu diperiksa batas minimum, jarak, selimut.
- B (ditolak): tabel praktis kantor saja; kurang adaptif.
Representasi tulangan: jalur tengah dengan radius (dipilih; panjang eksak, bisa digambar 3D dan 2D dari sumber yang sama) vs. daftar panjang lurus + faktor tekuk (ditolak; tak bisa digambar benar).

## Keputusan desain
Asumsi bawaan (bisa diubah di panel): fc' 25 MPa, fy ulir 420 MPa (D), fy polos 280 (P) untuk begel Ø6-Ø10 opsional, selimut balok/kolom 40, dak 20, sloof/pondasi 75 bila menyentuh tanah.
1. Detailing: begel kait 135° dengan ekstensi max(6db, 75); diameter dalam tekuk 4db (begel ≤D16), 6db (pokok D10-D25), 8db (D29+). Sambungan lewatan tarik kelas B (1,3 ld, min 300), tekan max(0,071 fy db, 300). Penyaluran kait standar dan ld dari pasal 25.4. Sambungan diletakkan di zona aman (kolom: di atas lantai, tidak di sambungan kolom-balok; balok: bawah dekat tumpuan, atas di lapangan) dan dibatalkan dengan peringatan bila tak muat.
2. Adaptif: tebal dak min L/20, L/24, L/28, L/10 (kantilever) untuk fy 420 dan tidak kurang dari 100 (atap) / 120 (lantai); tinggi balok min L/16, L/18,5, L/21, L/8; lebar balok h/1,5..h/2 dibulatkan 50 mm. As dari Mu (φ 0,9, blok Whitney), As min = max(0,25 sqrt(fc')/fy, 1,4/fy) bw d; susut dak 0,0018 Ag. Jumlah dan diameter batang dipilih dari D10-D25 dengan jarak bersih >= max(25, db) dan maksimal dua lapis; bila tak muat, lebar dinaikkan satu langkah (adaptif, tampil sebagai catatan). Begel dari Vu: sengkang rapat 2h dari tumpuan, jarak maks d/2 (maks 600; zona rapat d/4, 8db pokok, 24 db begel, 300). Kolom: Pu dari beban lantai x luas tributari atau input langsung; As dari kapasitas aksial rasio 1%-4%, min 4 batang D13, begel d/4 jarak sesuai pasal.
3. Schedule: BBS memakai kode bentuk, dimensi A/B/C, panjang potong dari jalur tengah, jumlah, berat 0,00617 d2 kg/m. Rencana potong batang 12 m memakai `core/schedule/nesting.js`. Bendrat default 1,5 persen dari berat besi (asumsi, dapat diubah). Wiremesh M6-M10 lembar 2,1 x 5,4 m, lewatan 2 kotak (hitungan lembar dengan sisa). Bekisting = luas sentuh (sisi + alas) dalam m2, plus lembar multipleks 1,22 x 2,44 dengan faktor sisa dapat diatur.
4. Modul: fase 1 inti + sloof, balok, kolom, ring balok; fase 2 dak (satu arah, dua arah, wiremesh atau besi dua lapis), kantilever (dak dan balok), tangga beton; fase 3 pile cap/bore pile, balok latei, kolom praktis, dinding penahan, dan permintaan lain. ICS-Pondasi disesuaikan ke pustaka baru tanpa mengubah parameter lama.
5. 2D: dimensi rantai berlapis (detail, as ke as, total) dengan tier otomatis; potongan melintang tiap elemen (begel, pokok, callout seperti 4D16, Ø8-150); label ditempatkan greedy dengan uji kotak batas, jika bentrok pindah tier atau samping; judul tidak boleh memotong dimensi. Tulangan digambar dari jalur (bukan hull cembung).
6. Audit visual (sudah dijalankan, 2026-12-16 atas 37 modul x 3 tampak): 109 tampilan dibuat, 3 tampak atas punya label dimensi menimpa judul (ICS-Wall, ICS-Pagar, ICS-Talang), tidak ada teks keluar kanvas atau menimpa bentuk, `ics-ui` tak punya geometri. Kekurangan utama: hanya dua dimensi per tampak (lebar total dan tinggi total), tanpa dimensi rinci. Pemeriksa tabrakan dijadikan tes regresi `tests/layout.mjs` untuk semua modul dan semua tampak.

## Pengujian
- Unit: panjang potong jalur (kasus tangan: begel 200x300 selimut 40 Ø8 = nilai tabel), ld/lewatan, As dari Mu (kasus contoh), pembulatan batang, adaptif (bentang naik berarti h naik, tebal dak naik berarti besi naik), monotonik dan batas.
- Properti: tak ada konfigurasi bawaan yang melanggar jarak min atau selimut.
- Layout: `tests/layout.mjs` (tabrakan teks-teks, teks-bentuk, di luar kanvas) semua modul dan tampak.
- Playwright smoke atas dist; Perbaikan bug: merah lalu hijau.

## Diserahkan ke pembangun
Tabel konstanta persis (pasal), pemilihan kode bentuk BBS, gaya garis callout, urutan penempatan label; catatan: pembangun harus menandai tiap asumsi yang bukan pasal langsung.

## Risiko
Angka struktur memengaruhi pembelian; keluaran wajib memuat peringatan dan asumsi. Bentang > 8 m, kantilever > 2 m, atau kolom dengan rasio > 4 persen memunculkan "perlu insinyur" dan menolak hasil otomatis.
