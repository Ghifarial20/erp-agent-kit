---
name: erp-feature
description: Workflow end-to-end untuk membangun, mengamankan, menguji, dan menyiapkan deploy satu fitur/modul ERP dengan tim subagent, dengan jumlah agent disesuaikan ukuran perubahan (S/M/L). Gunakan saat pengguna berkata "/erp-feature", "implementasikan modul ...", "bangun fitur ... di ERP", atau meminta fitur ERP dikerjakan sampai siap PR.
argument-hint: "<path plan disetujui, path spesifikasi, atau deskripsi fitur>"
---

# Workflow Fitur ERP

Input: $ARGUMENTS

Sesi utama adalah orkestrator: subagent tidak bisa memanggil subagent lain. Kit ini tidak menangani analisis bisnis atau desain UI; spesifikasi dan mockup datang dari pengguna.

## 0. Plan dulu (wajib)
- Input berupa plan berstatus `disetujui` → pakai plan itu.
- Selain itu → klasifikasikan terhadap PRD/BRD/desain; jika **di luar dokumen**, skill `erp-change` (CR) dulu. Lalu skill `grill-me` dan `erp-plan`. **Berhenti sampai pengguna membalas "setuju".** Hook memblokir perubahan sebelum itu.
- Di proyek ini gunakan Superpowers hanya untuk `test-driven-development` dan `systematic-debugging`; jangan jalankan brainstorming/writing-plans-nya (sudah digantikan grill-me & erp-plan, dan menjalankan keduanya menghabiskan token dua kali).

## 1. Persiapan (hemat token)
- Jika plan merujuk CR: pastikan `erp-prd update --cr <CR>` sudah dijalankan sebelum agent mengubah kode.
- Baca sekali di sesi utama: plan, file modul PRD yang dirujuk plan (`docs/prd/<modul>.md`), `docs/CODEMAP.md` (skill `erp-codemap`), dan bagian `## Stack` di `CLAUDE.md`. Load profil stack hanya bila `## Stack` belum memuat perintah yang dibutuhkan.
- Pencarian luas di repo ("di mana saja X dipakai") → delegasikan ke subagent bawaan **Explore** (murah, hanya mengembalikan kesimpulan), bukan dikerjakan agent development.
- Setiap agent menerima **paket tugas** ringkas, bukan instruksi membaca semua dokumen:
  ```
  Plan: docs/plans/<file>.md (bagian: <nama bagian>)
  Stack: <ringkasan 1 baris> · Perintah test terdampak: <perintah>
  Kebutuhan PRD: <ID + teks singkat + AC yang relevan untuk agent ini>
  Tugas Anda: <langkah plan untuk agent ini>
  File yang boleh dibuat/diubah: <dari "Rencana perubahan file">
  Konteks dari agent sebelumnya: <laporan serah-terima mereka, apa adanya>
  Memori: periksa memori Anda untuk modul ini; di akhir simpan pelajaran baru (jika ada)
  ```
- Buat branch `feat/<modul>-<fitur>` (tanya dulu jika ada perubahan belum di-commit) dan task list dari "Langkah eksekusi" plan.

## Workspace multi-repo
Jika ada `.claude/erp-workspace.json` (backend & frontend di repo terpisah):
- Path di plan dan paket tugas selalu diawali nama repo (`erp-backend/...`). Perintah test/lint diambil dari `CLAUDE.md` repo terkait dan dijalankan di folder repo itu.
- Branch dengan nama yang sama dibuat di **setiap repo yang disentuh plan**; commit dan PR per repo, deskripsi PR saling menautkan.
- Kontrak dulu: perubahan API ditulis di kontrak backend → jalankan `generateClient` frontend (hook mengingatkan) → baru frontend bekerja.
- Urutan merge/rilis mengikuti `releaseOrder` (backend dulu). Perubahan kontrak yang tidak kompatibel harus kompatibel-mundur selama transisi, atau dicatat di plan sebagai rilis bersamaan dengan persetujuan pengguna.
- `devops-engineer` memeriksa CI kedua repo, dan bahwa CI frontend membaca kontrak dari versi backend yang sesuai.

## 2. Jalankan agent sesuai ukuran plan
- **Mode eksekusi** mengikuti plan. `tim` → jalankan skill `erp-team` sebagai gantinya. `subagent` (default) → lanjutkan di bawah.
- Jika agent teams aktif (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`), **jangan memberi `name` saat memanggil subagent** di mode subagent: subagent yang diberi nama akan diluncurkan sebagai teammate.
- Untuk plan berukuran L tanpa mode eksekusi yang tertulis, tawarkan mode tim sekali (sebutkan biaya tokennya), lalu ikuti pilihan pengguna dan catat di plan.

| Tahap | S (kecil) | M (sedang) | L (besar) |
|---|---|---|---|
| `database-architect` | – | jika ada perubahan DB | ✓ |
| Kontrak API (sesi utama) | – | jika API berubah | ✓ |
| `backend-engineer` | jika perubahan di backend | ✓ (jika ada) | ✓ |
| `frontend-engineer` | jika perubahan di frontend | ✓ (jika ada) | ✓ |
| `security-auditor` | – | jika menyentuh auth, izin, uang, data pribadi | ✓ |
| `qa-engineer` | – (engineer menambah test sendiri) | ✓ | ✓ |
| `code-reviewer` | ✓ | ✓ | ✓ |
| `devops-engineer` | – | jika ada env var/migrasi/infra | ✓ |

Urutan bila dijalankan: database → kontrak → backend → frontend → (security + QA paralel) → review → devops.
- Kontrak API: tipe bersama jika backend & frontend sama-sama TypeScript, OpenAPI jika bahasanya berbeda, lewati jika server-rendered.
- Temuan BLOCK dari security atau bug dari QA → kirim ke engineer terkait, ulangi. Maksimal 3 putaran; perbaikan yang mengubah cakupan butuh persetujuan ulang.
- Blok `PERTANYAAN UNTUK PENGGUNA` dari agent → teruskan ke pengguna (gaya grill-me), catat jawabannya di plan.
- Jika ternyata ukuran plan salah (S ternyata butuh perubahan DB), berhenti, perbarui ukuran di plan, minta persetujuan ulang.

## 3. Selesai
1. Commit (Conventional Commits) — per repo di workspace multi-repo. Push dan PR hanya jika pengguna mengizinkan.
2. Perbarui plan: centang langkah, Status `selesai`.
3. Skill `erp-codemap update <modul>` dari laporan serah-terima agent (tanpa membaca ulang kode), lalu skill `erp-prd update <plan>` untuk menggabungkan fitur ini ke PRD.
4. Jika laporan agent menyebut pelajaran yang bertentangan dengan PRD/plan, tanyakan ke pengguna mana yang berlaku.
5. Laporkan ke pengguna secara ringkas: apa yang dibangun, hasil test & audit, temuan tersisa, langkah deploy. Sarankan **`/clear` sebelum fitur berikutnya** dan melanjutkan dengan `/erp-resume <plan>` jika pekerjaan ini belum tuntas.
