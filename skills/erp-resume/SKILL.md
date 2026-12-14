---
name: erp-resume
description: Melanjutkan pekerjaan ERP dari file plan di sesi baru yang bersih, tanpa membawa konteks percakapan lama. Gunakan saat pengguna berkata "/erp-resume <docs/plans/...md>", "lanjutkan plan ...", atau memulai sesi baru setelah /clear untuk melanjutkan fitur.
argument-hint: "<docs/plans/YYYY-MM-DD-slug.md>"
---

# Lanjutkan dari Plan

Plan: $ARGUMENTS (jika kosong: tampilkan daftar file di `docs/plans/` yang Status-nya bukan `selesai`/`dibatalkan`, dari baris Status saja, lalu minta pengguna memilih).

Prinsip: **satu fitur, satu sesi**. Semua keputusan sudah ada di plan, jadi sesi baru tidak perlu riwayat percakapan.

## Langkah
1. Baca plan sekali. Periksa baris **Status**:
   - `disetujui` → hook sudah membuka kunci perubahan (persetujuan tercatat oleh hook saat pengguna menyetujui). Lanjut.
   - `menunggu persetujuan` → tampilkan ringkasan plan dan minta persetujuan; jangan mengubah apa pun.
   - `selesai`/`dibatalkan` → beri tahu pengguna; jangan lanjut.
2. Baca file modul PRD yang dirujuk plan (`docs/prd/<modul>.md`) dan `docs/CODEMAP.md` (skill `erp-codemap`) — jangan menjelajah repo.
3. Tentukan posisi: langkah pertama di "Langkah eksekusi" yang belum dicentang. Cocokkan dengan `git status --short` dan `git log --oneline -10` (di workspace multi-repo: jalankan di setiap repo yang disentuh plan) untuk melihat apa yang sudah dikerjakan di sesi sebelumnya. Jika checklist dan git tidak cocok, tanyakan ke pengguna — jangan menebak.
4. Lanjutkan eksekusi dari langkah itu dengan workflow `erp-feature` (mulai dari tahap yang sesuai), memakai ukuran (S/M/L) yang tertulis di plan.
5. Setelah plan selesai: centang semua langkah, ubah Status menjadi `selesai`, jalankan `erp-codemap update <modul>` dan `erp-prd update <plan>`, lalu sarankan pengguna menjalankan `/clear` sebelum fitur berikutnya.
