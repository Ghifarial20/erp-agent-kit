---
name: erp-change
description: Change control untuk permintaan di luar BRD/PRD/desain - mengklasifikasikan permintaan, menulis Change Request (docs/changes/CR-NNNN-*.md) beserta analisis dampaknya, mencatat keputusan pengguna (setuju/tunda/tolak), mengelola backlog CR, dan membuat laporan perubahan. Gunakan saat permintaan baru tidak tercakup dokumen, saat pengguna berkata "/erp-change", "change request", "fitur tambahan", "di luar PRD", "hotfix", "backlog perubahan", atau "laporan perubahan".
argument-hint: "[<permintaan> | backlog | report | hotfix <CR untuk hotfix yang sudah dikerjakan>]"
---

# Change Control ERP

Argumen: $ARGUMENTS

Prinsip: **dokumen dulu, kode kemudian**. Kit ini dipakai untuk development setelah BRD/PRD/desain ada; permintaan di luar dokumen tidak langsung dikodekan. Satu-satunya pihak yang menyetujui adalah **pengguna (pemilik produk)**. Keputusannya dicatat oleh hook dari balasan pengguna — jangan menulis status keputusan sendiri.

## 1. Klasifikasi (selalu, untuk setiap permintaan perubahan)
Bandingkan dengan PRD (`erp-prd check`), BRD/dokumen sumber di `docs/prd/source/`, dan desain/prototype yang dirujuk PRD:
| Klasifikasi | Artinya | Jalur |
|---|---|---|
| **tercakup** | Sudah ada kebutuhannya di PRD | Plan biasa, rujuk ID PRD |
| **klarifikasi** | Dokumen ambigu; permintaan memperjelas tanpa menambah cakupan | Catat jawaban di PRD (bagian kebutuhan terkait), plan rujuk ID PRD |
| **bug** | Kode menyimpang dari dokumen | Plan perbaikan (Jenis: perbaikan bug), rujuk ID PRD |
| **di luar dokumen** | Fitur baru, perubahan perilaku/aturan bisnis/alur/tampilan yang disepakati | **Change Request** (langkah 2) |
| **non-fungsional** | Tidak mengubah perilaku (refactor murni, upgrade dependency, CI) | Plan berklasifikasi non-fungsional |
Sampaikan klasifikasi dan alasannya ke pengguna dalam satu kalimat. Jika ragu antara klarifikasi dan di luar dokumen, tanyakan — jangan memilih yang lebih ringan diam-diam.

## 2. Tulis Change Request
1. Nomor: CR berikutnya di `docs/changes/` (`CR-0001`, `CR-0002`, ...). File: `docs/changes/CR-NNNN-<slug>.md` dari `templates/cr.md`.
2. Isi dari grill-me dan repo (bukan tebakan): permintaan apa adanya, alasan bisnis, kebutuhan PRD/layar desain yang terdampak, dampak (modul, database, API, izin, laporan, data lama), ukuran S/M/L, risiko, opsi (mis. versi minimal vs lengkap), feature flag atau tidak, dan **usulan perubahan PRD** (kebutuhan baru dengan ID usulan, kebutuhan yang berubah beserta teks lama → baru).
3. Status awal `menunggu keputusan`.
4. Untuk CR yang akan langsung dikerjakan, tulis juga plan-nya (skill `erp-plan`) yang merujuk CR ini, sehingga pengguna cukup **sekali** membalas:
   - **"setuju"** → CR dan plan disetujui (dicatat hook),
   - **"tunda"** → CR masuk backlog, plan dibatalkan,
   - **"tolak"** → CR ditolak, plan dibatalkan (minta alasannya untuk dicatat).
   Jika pengguna ingin memutuskan CR dulu sebelum plan, tulis CR saja; "setuju" lalu hanya menyetujui CR.

## 3. Setelah disetujui — dokumen dulu
1. `erp-prd update --cr CR-NNNN`: tambahkan/ubah kebutuhan sesuai usulan (kolom CR terisi), naikkan versi PRD, catat di Riwayat. Jika menyangkut UI yang berbeda dari prototype, isi bagian "Penyimpangan dari desain" di file modul PRD.
2. Baru kemudian kerjakan plan. Hook memblokir perubahan kode selama PRD belum mencatat CR yang dirujuk plan.
3. Setelah plan selesai, ubah Status CR menjadi `selesai` dan tautkan plan-nya.

## `backlog`
Tampilkan CR berstatus `ditunda` dan `menunggu keputusan` (baca baris Status saja): nomor, judul, ukuran, tanggal, modul. Sarankan membahasnya di akhir fase agar cakupan fase berjalan tidak terus bertambah.

## `report`
Ringkasan untuk pemilik dokumen (BRD/PRD/desain): CR per status dalam periode yang diminta, kebutuhan PRD yang berubah karena CR, versi PRD awal → sekarang, penyimpangan dari desain, dan entri `docs/changes/tanpa-plan.md` (termasuk hotfix yang belum punya CR). Tampilkan di chat; simpan ke `docs/changes/LAPORAN-YYYY-MM-DD.md` bila pengguna meminta.

## `hotfix`
Untuk perbaikan darurat yang sudah dikerjakan dengan "langsung kerjakan" (tercatat `[HOTFIX — CR wajib menyusul]` di `docs/changes/tanpa-plan.md`): tulis CR-nya sekarang dengan apa yang sudah diubah, lalu minta keputusan pengguna seperti biasa.
