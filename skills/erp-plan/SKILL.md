---
name: erp-plan
description: Membuat plan perubahan tertulis yang harus disetujui pengguna sebelum agent mengubah apa pun di proyek ERP. Gunakan untuk SETIAP prompt baru tentang proyek ERP yang meminta atau menyiratkan perubahan, baik berbentuk pernyataan ("tambahkan approval PO") maupun pertanyaan ("bisa tidak PO dibuat bertingkat?"), dan saat pengguna berkata "/erp-plan", "buat plan", "rencanakan dulu".
argument-hint: "[prompt/perubahan yang direncanakan]"
---

# Plan Perubahan ERP

Prompt: $ARGUMENTS (jika kosong, gunakan prompt terakhir pengguna)

Hook kit memblokir semua penulisan file dan perintah yang mengubah repo sampai pengguna menyetujui plan. Pengecualian: file plan itu sendiri di `docs/plans/`.

## 1. Klasifikasikan prompt
- **Pertanyaan informasi** (tidak meminta perubahan, mis. "bagaimana alur posting jurnal sekarang?") → jawab langsung dengan membaca repo. Tidak perlu plan. Jika jawabannya mengarah ke perubahan, tawarkan membuat plan — jangan langsung mengubah.
- **Permintaan perubahan** (termasuk pertanyaan yang menyiratkan perubahan, mis. "bisa tambahkan diskon per baris?") → lanjut ke langkah 2.
- Ragu → tanyakan ke pengguna mana yang dimaksud.

## 1b. Klasifikasi terhadap dokumen (wajib untuk permintaan perubahan)
Tentukan klasifikasi seperti di skill `erp-change`: **tercakup**, **klarifikasi**, **bug**, **di luar dokumen**, atau **non-fungsional**. Permintaan **di luar dokumen** wajib lewat Change Request (`erp-change`): tulis CR-nya, lalu plan ini merujuk CR tersebut. Plan tanpa rujukan (ID PRD, CR, atau klasifikasi non-fungsional) tidak bisa disetujui — hook menahan persetujuannya.

## 2. Pahami dulu — `grill-me`
Jalankan skill `grill-me` kecuali prompt sudah sepenuhnya jelas (semua kategori di grill-me terjawab oleh prompt atau repo). Bahkan untuk perubahan kecil, konfirmasi minimal satu hal yang paling mungkin disalahpahami.

## 3. Tulis plan
Salin `templates/plan.md` ke `docs/plans/YYYY-MM-DD-<slug>.md` dan isi:
- Gunakan skill `erp-stack-profiles` dan `erp-file-structure` untuk menentukan file yang dibuat/diubah dan lokasinya.
- Bagian **Asumsi harus kosong**. Jika masih ada asumsi, ubah menjadi pertanyaan dan kembali ke `grill-me`.
- Setiap keputusan mencantumkan sumbernya (pengguna atau path di repo).
- Untuk perubahan kecil, gunakan bentuk ringkas (bagian yang tidak relevan ditulis "Tidak ada").
- Isi **Klasifikasi** dan bagian **Referensi PRD** (wajib: minimal satu ID kebutuhan PRD atau satu CR, kecuali non-fungsional): ID kebutuhan yang dikerjakan plan ini, dan **Perubahan PRD** (kebutuhan baru/berubah) yang akan digabungkan setelah selesai. Konflik dengan PRD harus sudah diputuskan pengguna di grill-me.
- Gunakan `docs/CODEMAP.md` untuk menentukan file yang terdampak; buka kode hanya untuk hal yang tidak ada di peta.
- Tentukan **Ukuran** (menentukan agent mana yang dijalankan `erp-feature`, jadi menghemat token):
  - **S**: 1–3 file, satu sisi (backend *atau* frontend), tanpa perubahan DB/API/izin. Contoh: ubah label, validasi sederhana.
  - **M**: satu modul, boleh menyentuh DB atau API, tanpa infrastruktur baru.
  - **L**: fitur/modul baru, lintas modul, atau menyentuh auth/uang/infrastruktur.
  Tulis alasan ukurannya dalam satu kalimat.
- Tentukan **Mode eksekusi**: `subagent` (default). `tim` hanya bila ukuran L, pekerjaan bisa dibagi ke set file yang tidak tumpang tindih, agent teams aktif, dan pengguna menyetujui biaya token tambahannya. Untuk mode tim, kolom Agent di "Rencana perubahan file" menjadi dasar kepemilikan file per teammate.

## 4. Minta persetujuan
Jika plan merujuk CR yang masih menunggu keputusan, sebutkan bahwa balasan "setuju" menyetujui CR **dan** plan sekaligus, sedangkan "tunda"/"tolak" adalah keputusan untuk CR-nya.
Tampilkan ringkasan plan di chat (tujuan, daftar perubahan file, perubahan database/API, risiko) beserta path file plan, lalu minta persetujuan eksplisit: **"Balas *setuju* untuk menjalankan plan ini, atau sebutkan yang perlu diubah."**
- Jika pengguna meminta perubahan → perbarui plan → minta persetujuan lagi.
- Pengguna bisa melewati plan untuk satu prompt dengan menulis "tanpa plan" atau "langsung kerjakan" — **hanya untuk perubahan tanpa perubahan perilaku**; hook mencatatnya di `docs/changes/tanpa-plan.md`. Jika ternyata mengubah perilaku, berhenti dan buat CR.

## 5. Eksekusi sesuai plan
Setelah disetujui:
- Jika plan merujuk CR: jalankan `erp-prd update --cr <CR>` **sebelum** mengubah kode (hook memblokir kode sampai PRD mencatat CR itu). Setelah selesai, ubah Status CR menjadi `selesai`.
- Fitur ERP penuh → jalankan workflow `erp-feature` dengan path plan sebagai input. Perubahan kecil → panggil agent yang sesuai langsung, sertakan path plan.
- Setiap agent menerima path plan dan hanya mengerjakan bagiannya.
- Centang langkah di bagian "Langkah eksekusi" saat selesai, ubah Status menjadi `selesai` di akhir, lalu jalankan `erp-codemap update <modul>` dan `erp-prd update <plan>`.
- Status `disetujui` dicatat oleh hook saat pengguna menyetujui — jangan menulisnya sendiri (hook akan mengembalikannya ke `menunggu persetujuan`). Pekerjaan yang terputus dilanjutkan di sesi baru dengan `/erp-resume <plan>`.
- **Penyimpangan**: jika selama eksekusi ternyata plan tidak bisa diikuti (kode berbeda dari dugaan, butuh file/dependency tambahan, ada pertanyaan baru), berhenti, perbarui plan, jelaskan perbedaannya ke pengguna, dan minta persetujuan ulang. Jangan memutuskan sendiri.

## 6. Prompt baru di tengah pekerjaan
Setiap prompt baru dari pengguna yang mengubah arah (bukan sekadar "setuju"/"lanjut") membutuhkan plan baru atau revisi plan yang ada, dengan persetujuan ulang.
