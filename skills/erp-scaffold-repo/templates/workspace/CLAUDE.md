# {{NAMA}} — Workspace ERP (erp-agent-kit, multi-repo)
<!-- Dimuat di setiap sesi: jaga di bawah 60 baris. Aturan stack ada di CLAUDE.md masing-masing repo. -->

## Repo
| Folder | Peran | Stack & perintah |
|---|---|---|
| `erp-backend/` | API, database, kontrak `contracts/openapi.yaml` | `erp-backend/CLAUDE.md` |
| `erp-frontend/` | UI, klien API hasil generate di `src/api/generated/` | `erp-frontend/CLAUDE.md` |
Daftar mesin-baca: `.claude/erp-workspace.json`. Urutan rilis: backend dulu, lalu frontend.

## Alur kerja wajib
1. Pertanyaan informasi → jawab langsung tanpa mengubah apa pun.
2. Perubahan → `grill-me` → `erp-plan` (plan di `docs/plans/` workspace, path file diawali nama repo) → tunggu "setuju" → kerjakan sesuai plan.
   Klasifikasi dulu terhadap BRD/PRD/desain. Di luar dokumen → `/erp-change` (CR; pengguna satu-satunya penyetuju: "setuju"/"tunda"/"tolak"), PRD diperbarui sebelum kode.
3. Satu fitur, satu sesi: `/clear` lalu `/erp-resume <plan>`.
4. Kontrak berubah di backend → generate ulang klien di frontend (hook mengingatkan); jangan menulis tipe API dengan tangan.
5. Mode tim (eksperimental) hanya untuk plan ukuran L: `/erp-team <plan>`.
6. Superpowers: hanya `test-driven-development` dan `systematic-debugging`.

## Dokumen (di workspace, bukan di repo kode)
- Memori agent: `.claude/agent-memory/<agent>/` (di workspace; dirawat dengan `/erp-memory`)
- PRD: `docs/prd/` · Plan: `docs/plans/` · Indeks peta kode: `docs/CODEMAP.md` (menunjuk ke `<repo>/docs/CODEMAP.md`)

## Git
- Setiap repo punya branch, commit, dan PR sendiri dengan nama branch yang sama (`feat/<modul>-<fitur>`); deskripsi PR saling menautkan.
- Workspace repo hanya berisi dokumen ini; kedua repo kode di-ignore.
