---
name: erp-prd
description: Mengelola PRD proyek ERP di docs/prd/ sebagai sumber kebenaran lintas sesi - mengimpor PRD yang diberikan pengguna (md, docx, pdf, teks, link), menyusun PRD dari fitur/plan yang sudah dibangun, menggabungkan setiap fitur yang selesai ke PRD, dan memeriksa konflik prompt baru dengan PRD. Gunakan saat pengguna berkata "/erp-prd", "ini PRD saya", "simpan PRD", "gabungkan ke PRD", "update PRD", "apa isi PRD", atau memberikan dokumen kebutuhan produk.
argument-hint: "[import <file/teks/link> | init | update <plan> | check <prompt> | <pertanyaan tentang PRD>]"
---

# PRD Proyek ERP

Argumen: $ARGUMENTS

PRD menjawab **apa dan mengapa** (kebutuhan, aturan bisnis, acceptance criteria). `docs/CODEMAP.md` menjawab **di mana** kodenya. Plan menjawab **bagaimana** satu perubahan dikerjakan.

## Struktur (hemat token)
```
docs/prd/
├── README.md          # indeks: visi, pengguna, daftar modul + status, glosarium singkat, riwayat (≤ 80 baris)
├── <modul>.md         # satu file per modul: kebutuhan bernomor, aturan bisnis, AC, status (templates/prd-module.md)
└── source/            # dokumen PRD asli dari pengguna, disimpan apa adanya
```
- ID kebutuhan: `<PREFIX>-<nnn>` per modul (mis. `PUR-001` purchasing, `INV-003` inventory). ID tidak pernah dipakai ulang; kebutuhan yang dibatalkan ditandai `dibatalkan`, tidak dihapus.
- Agent membaca `README.md` (ringkasannya juga disuntikkan hook di awal setiap sesi), lalu **hanya** file modul yang relevan. Jangan membaca seluruh folder.

## `import` — pengguna memberikan PRD
1. Simpan dokumen asli apa adanya di `docs/prd/source/<YYYY-MM-DD>-<nama>.<ext>` (teks yang ditempel → `.md`). Sumber yang bisa dibaca: md/txt langsung; PDF dengan Read; docx dengan `pandoc -t gfm` bila tersedia (jika tidak, minta pengguna mengekspor ke PDF/markdown); Google Doc/Notion lewat connector bila terhubung, jika tidak minta pengguna mengekspor.
2. Pecah isinya ke struktur di atas memakai `templates/`. **Pertahankan makna asli** — jangan menambah kebutuhan, angka, atau aturan yang tidak ada di dokumen. Beri ID ke setiap kebutuhan.
3. Kumpulkan yang ambigu, bertentangan, atau tidak lengkap ke bagian **Pertanyaan terbuka** di file modulnya, lalu tanyakan ke pengguna dengan gaya `grill-me` (kelompokkan yang tidak saling bergantung).
4. Jika PRD sudah ada, jangan menimpa: tampilkan perbedaannya (kebutuhan baru, berubah, hilang) dan minta pengguna memutuskan per poin. Dokumen asli lama tetap di `source/`.
5. Tampilkan ringkasan hasil (jumlah modul, kebutuhan, pertanyaan terbuka) dan minta konfirmasi.

## `init` — belum ada PRD, susun dari yang sudah ada
Bangun PRD dari `docs/specs/`, `docs/plans/` berstatus `selesai`, dan `docs/CODEMAP.md` — tanpa menjelajah kode. Tandai setiap kebutuhan dengan status `selesai` (sudah dibangun) atau `direncanakan`. Yang tidak bisa dipastikan masuk **Pertanyaan terbuka**. Minta konfirmasi pengguna.

## `update <plan>` — gabungkan fitur yang selesai (otomatis di akhir setiap plan)
Dari plan yang selesai (bukan dari membaca kode):
- Kebutuhan baru → tambahkan ke file modul dengan ID baru, status `selesai`, tautan plan.
- Kebutuhan yang diubah → perbarui teksnya, catat versi lama satu baris di bawahnya.
- Keputusan dari `grill-me` yang berlaku permanen (aturan bisnis, batas nominal, izin) → masuk ke bagian Aturan bisnis modul.
- Tambah satu baris di **Riwayat** `README.md`: tanggal, ID yang berubah, path plan. Simpan hanya 15 entri terakhir; ringkas yang lebih lama menjadi satu baris per bulan.
- Perbarui status modul di tabel `README.md`.
Perubahan "tanpa plan" yang mengubah perilaku tetap dicatat satu baris di Riwayat.

## `update --cr <CR-NNNN>` — CR disetujui (SEBELUM kode)
Terapkan bagian "Usulan perubahan PRD" dari file CR: kebutuhan baru mendapat ID baru dengan kolom CR terisi; kebutuhan yang berubah diperbarui dan teks lamanya dicatat satu baris di bawahnya (`dulu: ... (diubah oleh CR-NNNN)`). Naikkan versi PRD (minor: `1.0` → `1.1`), tambahkan baris Riwayat yang menyebut CR-nya, dan isi "Penyimpangan dari desain" bila CR mengubah UI dari prototype. Hook memeriksa nomor CR sudah tercatat di PRD sebelum kode boleh diubah.

## `baseline <versi> [catatan]`
Tandai PRD saat ini sebagai baseline yang disepakati (mis. `1.0` untuk fase 1): tulis `Baseline: v<versi> (<tanggal>, <catatan>)` di header `README.md`, dan sarankan pengguna membuat tag git `prd-v<versi>` di repo tempat PRD berada. Laporan perubahan (`erp-change report`) membandingkan PRD sekarang dengan baseline terakhir.

## `check <prompt>` — dipakai grill-me dan erp-plan
Bandingkan permintaan dengan PRD modul terkait. Laporkan:
- **Konflik**: permintaan bertentangan dengan kebutuhan/aturan yang ada (sebut ID-nya). Jangan memilih sendiri — tanyakan ke pengguna mana yang berlaku; jika PRD yang berubah, catat di plan sebagai "Perubahan PRD".
- **Sudah ada**: permintaan sudah tercakup kebutuhan lain (sebut ID).
- **Baru**: kebutuhan yang belum ada di PRD → klasifikasi **di luar dokumen**, lanjut ke skill `erp-change`.

## Pertanyaan tentang PRD
Jawab dari `README.md` dan file modul terkait, dengan ID kebutuhan sebagai rujukan.
