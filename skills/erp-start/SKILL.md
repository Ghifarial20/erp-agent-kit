---
name: erp-start
description: Langkah pertama untuk siapa pun yang baru membuka project ERP dengan erp-agent-kit - menjalankan pemeriksaan (doctor), menjelaskan alur kerja kit dalam lima langkah, mendeteksi keadaan project (CLAUDE.md belum diisi, workspace belum lengkap, PRD/baseline belum ada, CODEMAP belum ada), dan menawarkan langkah berikutnya yang tepat. Gunakan saat pengguna berkata "/erp-start", "mulai", "baru bergabung", "cara pakai kit ini", atau setelah kit baru dipasang.
---

# Mulai dengan erp-agent-kit

Tujuan: dalam satu giliran, orang baru tahu apakah setupnya beres, bagaimana cara kerja kit, dan apa yang harus dilakukan berikutnya. Jangan mengubah file apa pun di skill ini — hanya memeriksa, menjelaskan, dan menawarkan.

## 1. Periksa
Jalankan dari root project/workspace: `node "${CLAUDE_PLUGIN_ROOT}/hooks/scripts/erp-doctor.mjs" .`
Tampilkan hanya baris ✗ dan ⚠ beserta perbaikannya. Jika ada ✗, bantu perbaiki itu dulu (dengan persetujuan pengguna) sebelum lanjut.
Jika skrip tidak ditemukan, kit belum terpasang di sini: sarankan `npx github:Ghifarial20/erp-agent-kit install .` dari folder project, lalu buka sesi baru.

## 2. Jelaskan alur kerja (singkat, maksimal 8 baris)
1. Dokumen dulu: BRD/PRD/desain disimpan di `docs/prd/` (`/erp-prd import`), lalu ditandai baseline.
2. Setiap permintaan perubahan diklasifikasikan terhadap dokumen; yang di luar dokumen menjadi Change Request.
3. Claude bertanya dulu (grill-me), lalu menulis plan di `docs/plans/`.
4. Tidak ada kode yang berubah sebelum pengguna membalas **setuju** (CR: **setuju / tunda / tolak**).
5. Tim agent mengerjakan sesuai plan: database → backend → frontend → security & QA → review → kesiapan deploy; pelajaran disimpan di memori agent.
Sebutkan juga: `/erp-resume` untuk melanjutkan di sesi baru, "langsung kerjakan" hanya untuk perubahan tanpa perubahan perilaku.

## 3. Deteksi keadaan dan tawarkan langkah berikutnya
Periksa berurutan dan berhenti pada yang pertama belum beres (baca seperlunya: baris tertentu, bukan seluruh file):
| Keadaan | Tawarkan |
|---|---|
| `CLAUDE.md` masih berisi `{{...}}` atau belum ada | Isi Stack & Perintah: `/erp-scaffold-repo` (project baru) atau deteksi dari repo yang ada (grill-me untuk yang tidak bisa dideteksi) |
| `.claude/erp-workspace.json` ada tetapi repo belum di-clone | Perintah `git clone` dari doctor |
| Belum ada `.claude/erp-structure.json` di repo kode | `/erp-file-structure init` |
| Belum ada `docs/prd/README.md` | `/erp-prd import <file BRD/PRD>`; jika belum ada dokumen, jelaskan bahwa kit ini dipakai setelah dokumen ada |
| PRD tanpa baris `Baseline:` | `erp-prd baseline 1.0` |
| Belum ada `docs/CODEMAP.md` dan repo sudah berisi kode | `/erp-codemap init` |
| Semua beres | Lanjutkan pekerjaan: `/erp-resume` untuk plan yang belum selesai (cek `docs/plans/` berstatus `disetujui`), `/erp-change backlog` untuk CR tertunda, atau `/erp-feature <fitur berikutnya dari PRD>` |

Sebutkan bahwa pegangan harian (aturan penting, balasan yang dikenali, arti pesan "Diblokir", cara menjalankan aplikasi) ada di `docs/erp-agent-kit/CATATAN.md` (atau `CATATAN.md` di root workspace dari template).

Akhiri dengan satu pertanyaan: langkah mana yang ingin dikerjakan sekarang.
