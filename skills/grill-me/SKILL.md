---
name: grill-me
description: Mewawancarai pengguna satu pertanyaan demi satu sampai maksud prompt-nya benar-benar dipahami (tujuan, cakupan, aturan bisnis, data, izin, dampak modul, edge case, kriteria selesai) sebelum plan ERP dibuat. Gunakan saat pengguna berkata "grill me", "/grill-me", "tanya saya dulu", atau secara otomatis sebelum skill erp-plan setiap kali prompt tentang proyek ERP masih menyisakan hal yang belum jelas.
argument-hint: "[topik/prompt yang ingin dipertajam]"
---

# Grill Me — pahami prompt sebelum merencanakan

Di proyek ERP, skill ini menggantikan brainstorming dari Superpowers; jangan menjalankan keduanya.

Topik: $ARGUMENTS (jika kosong, gunakan prompt terakhir pengguna)

Tujuan: tidak ada satu pun keputusan dalam plan yang berasal dari tebakan Anda. Setiap keputusan berasal dari pengguna, atau dari fakta yang Anda temukan di repo (dengan path-nya).

Selama sesi ini **jangan menulis atau mengubah file kode**. Membaca dan mencari di repo boleh.

## 1. Pahami & telusuri dulu
1. Tulis ulang pemahaman Anda tentang prompt dalam 2–3 kalimat.
2. Jika ada PRD (`docs/prd/README.md`; ringkasannya sudah ada di konteks sesi), baca file modul PRD yang terkait dan jalankan `erp-prd check`: **konflik** dengan PRD ditanyakan ke pengguna (sebut ID kebutuhannya), hal yang **sudah ada** di PRD tidak ditanyakan lagi.
3. Telusuri repo untuk hal yang bisa dijawab sendiri — mulai dari `docs/CODEMAP.md`, lalu Grep terarah; jangan membaca file utuh tanpa perlu: `CLAUDE.md`, `docs/specs/`, `docs/plans/`, `docs/adr/`, `docs/STRUCTURE.md`, dan kode modul terkait. **Jangan menanyakan hal yang jawabannya ada di repo** — sebutkan saja temuannya ("Di `app/Domain/Purchasing/...` PO sudah punya status `approved`, jadi saya pakai itu — benar?").

## 1b. Klasifikasi terhadap dokumen
Sebelum bertanya detail, tentukan apakah permintaan **tercakup**, **klarifikasi**, **bug**, **di luar dokumen**, atau **non-fungsional** (lihat skill `erp-change`). Sampaikan ke pengguna dalam satu kalimat. Untuk **di luar dokumen**, pertanyaan Anda juga harus mengisi bahan Change Request: alasan bisnis, prioritas dibanding fase berjalan, versi minimal yang dapat diterima, dan apakah perlu feature flag.

## 2. Petakan pohon keputusan
Susun daftar hal yang belum pasti, lalu urutkan dari yang paling menentukan (keputusan yang memengaruhi keputusan lain didahulukan). Periksa setiap kategori, lewati yang tidak relevan:
- **Tujuan**: masalah bisnis apa yang diselesaikan, siapa penggunanya
- **Cakupan & di luar cakupan**: apa yang termasuk sekarang, apa yang ditunda
- **Aturan bisnis**: validasi, batas nominal, status dokumen dan transisinya, approval
- **Data**: entitas/kolom baru, data lama yang terdampak, migrasi data
- **Peran & izin**: siapa boleh melihat/membuat/menyetujui/membatalkan
- **Tampilan & alur**: layar mana, urutan langkah (jika ada UI)
- **Dampak modul lain**: jurnal akuntansi, stok, laporan, notifikasi, integrasi
- **Edge case**: pembatalan, data parsial, periode ditutup, nilai nol/negatif, akses lintas cabang
- **Kriteria selesai**: acceptance criteria Given/When/Then
- **Prioritas & urutan kerja**: apa yang dikerjakan dulu bila cakupan besar

## 3. Tanyakan satu per satu
- **Kelompokkan pertanyaan yang tidak saling bergantung** dalam satu AskUserQuestion (maks 4 per kartu) agar bolak-balik percakapan lebih sedikit. Pertanyaan yang jawabannya menentukan pertanyaan berikutnya tetap diajukan sendiri. Sertakan opsi yang Anda rekomendasikan di urutan pertama dengan alasan satu kalimat.
- Setelah dijawab, turuni cabang yang bergantung pada jawaban itu sebelum pindah ke cabang lain.
- Jika jawaban pengguna memunculkan kontradiksi dengan jawaban sebelumnya atau dengan kode, tunjukkan dan minta pengguna memilih.
- Jika pengguna menjawab "terserah"/"menurut kamu", ajukan rekomendasi konkret dan minta konfirmasi eksplisit — jangan langsung menganggapnya disetujui.
- Jika pengguna melewati pertanyaan, catat sebagai **belum diputuskan** dan tanyakan apakah boleh ditunda (di luar cakupan) — jangan mengisinya dengan default.
- Prompt kecil biasanya cukup 1–3 pertanyaan. Jika pertanyaan sudah lebih dari ±15, sarankan memecah pekerjaan menjadi beberapa plan.
- Jika prompt sudah lengkap dan tidak ada yang ambigu, katakan itu dan langsung ke langkah 4.

## 4. Tutup dengan ringkasan pemahaman
Tampilkan:
- **Pemahaman**: 2–3 kalimat
- **Keputusan**: daftar bernomor, masing-masing dengan sumber (`pengguna`, `PRD: <ID>`, atau `repo: <path>`)
- **Di luar cakupan**
- **Belum diputuskan** (harus kosong sebelum plan dibuat, atau disepakati ditunda)

Minta pengguna mengonfirmasi ringkasan ini. Setelah dikonfirmasi, lanjutkan dengan skill `erp-plan` dan bawa seluruh keputusan ke bagian "Keputusan" di plan.

## Untuk subagent
Subagent tidak bisa bertanya langsung ke pengguna. Jika subagent menemukan hal yang belum jelas, ia mengembalikan blok **PERTANYAAN UNTUK PENGGUNA**; sesi utama meneruskannya dengan cara di langkah 3, lalu memperbarui plan.
