---
name: erp-team
description: Mode tim opsional (eksperimental) - menjalankan plan ERP yang sudah disetujui dengan agent teams Claude Code, yaitu beberapa teammate paralel (backend, frontend, QA, dst.) yang berbagi daftar tugas dan saling berkirim pesan, dengan kepemilikan file per teammate yang ditegakkan hook. Gunakan HANYA saat pengguna berkata "/erp-team", "pakai mode tim", "jalankan dengan agent teams", atau menyetujui tawaran mode tim untuk plan berukuran L.
argument-hint: "<docs/plans/...md yang sudah disetujui>"
---

# Mode Tim ERP (agent teams, eksperimental)

Plan: $ARGUMENTS

Mode tim lebih cepat untuk pekerjaan yang benar-benar paralel, tetapi **jauh lebih boros token** (setiap teammate adalah sesi Claude terpisah) dan fiturnya masih eksperimental. Mode default kit tetap subagent (`erp-feature`).

## 0. Syarat — periksa semua, berhenti jika ada yang tidak terpenuhi
1. Agent teams aktif: `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` (di environment atau `env` pada settings). Jika belum, jelaskan cara mengaktifkannya dan efek sampingnya (lihat README kit), lalu berhenti.
2. Sesi interaktif (bukan `-p`/headless) — teammate tidak bisa dibuat di sesi non-interaktif.
3. Plan berstatus `disetujui` dan berukuran **L**, atau pengguna secara eksplisit meminta mode tim untuk plan ini.
4. Pekerjaan bisa dibagi menjadi set file yang **tidak tumpang tindih**. Jika dua peran harus mengedit file yang sama, gunakan `erp-feature` (subagent) saja.
5. Tanyakan konfirmasi singkat ke pengguna, sebutkan jumlah teammate dan bahwa biaya token akan berlipat sesuai jumlahnya.

## 1. Manifest tim
Tulis `.claude/erp-team.json` dari tabel "Rencana perubahan file" di plan, memakai `templates/erp-team.json`:
- Satu entri per teammate: `name` (pendek, mis. `backend`), `agentType` (agent kit, mis. `backend-engineer`), `owns` (glob file yang hanya boleh ditulis teammate itu).
- Workspace multi-repo: glob di `owns` diawali nama repo (`erp-backend/app/**`), dan `baseRef` berupa objek per repo, mis. `{"erp-backend": "<sha>", "erp-frontend": "<sha>"}`.
- `baseRef`: hasil `git rev-parse HEAD` saat tim dimulai (dipakai hook untuk mengecek tugas benar-benar menghasilkan perubahan).
- `leadOwns`: file yang hanya ditulis lead — plan, PRD, CODEMAP, manifest, dan kontrak API.
- 3–5 teammate. Gabungkan peran kecil; `security-auditor` dan `code-reviewer` hanya membaca, jadi `owns` mereka kosong.
- Hook `team-guard` menegakkan manifest ini selama `status` = `aktif`.

## 2. Kontrak API lebih dulu
Lead menulis kontrak (tipe bersama atau `contracts/openapi.yaml`) sebelum teammate backend/frontend mulai, supaya keduanya bisa bekerja paralel tanpa menebak.

## 3. Daftar tugas bersama
Buat tugas dengan TaskCreate. Format subjek wajib (dicek hook): `[<nama-teammate>] <ID PRD atau langkah plan> <judul>`, mis. `[backend] PUR-004 endpoint approve PO`. Atur ketergantungan:
```
[db] skema + migrasi ──► [backend] ──┬──► [security] audit ──┐
 kontrak (lead) ───────► [frontend] ─┘──► [qa] test AC ──────┴──► [reviewer] ──► [devops]
```
5–6 tugas per teammate cukup; tugas terlalu kecil membuang token koordinasi.

## 4. Spawn teammate
Panggil teammate **dengan nama** dan tipe agent kit, mis. "spawn teammate `backend` memakai agent type `backend-engineer`". Prompt spawn = paket tugas (lihat `erp-feature` langkah 1) ditambah:
- path manifest dan file yang dimiliki teammate,
- "Ikuti bagian *Mode tim* di instruksi agent Anda".
Teammate memuat CLAUDE.md, skill, dan MCP proyek sendiri, tetapi **tidak** mewarisi percakapan lead — semua konteks yang dibutuhkan harus ada di prompt spawn.

## 5. Selama berjalan (lead)
- Jangan mengimplementasikan sendiri; tunggu teammate. Pantau, arahkan, dan teruskan **pertanyaan bisnis** dari teammate ke pengguna (gaya grill-me) — teammate tidak boleh berasumsi.
- Pertanyaan teknis antar-teammate (mis. frontend ↔ backend soal bentuk respons) boleh langsung lewat pesan.
- Penyimpangan dari plan → hentikan tugas terkait, revisi plan, minta persetujuan ulang.
- Hook `TaskCompleted` menolak tugas implementasi yang ditandai selesai tanpa perubahan file milik teammate itu.

## 6. Selesai
1. Pastikan semua tugas selesai dan `reviewer` memberi APPROVE.
2. Minta setiap teammate shut down.
3. Ubah `status` manifest menjadi `selesai` (kunci kepemilikan file terlepas).
4. Commit; push/PR hanya dengan izin pengguna. Perbarui plan (Status `selesai`), `erp-codemap update <modul>`, `erp-prd update <plan>`.

## Jika macet
- Tugas tampak macet: cek apakah pekerjaannya sebenarnya selesai, lalu perbarui statusnya.
- `/resume` atau `/rewind` tidak memulihkan teammate in-process. Lanjutkan dengan `/erp-resume <plan>` (mode subagent), atau spawn teammate baru dari manifest yang sama.
