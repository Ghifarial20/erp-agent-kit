# {{NAMA_REPO}} — ERP (erp-agent-kit)
<!-- Dimuat di SETIAP sesi dan subagent: jaga di bawah 100 baris. Detail taruh di docs/. -->

## Alur kerja wajib
1. Pertanyaan informasi → jawab langsung, tanpa mengubah apa pun.
2. Permintaan perubahan → `grill-me` (tanya, jangan berasumsi) → `erp-plan` (docs/plans/) → tunggu "setuju" → kerjakan persis sesuai plan. Hook mengunci perubahan sampai disetujui; "tanpa plan" melewati untuk perubahan kecil.
   Klasifikasi dulu terhadap BRD/PRD/desain. Di luar dokumen → `/erp-change` (CR; pengguna satu-satunya penyetuju: "setuju"/"tunda"/"tolak"), PRD diperbarui sebelum kode.
3. Lanjutkan pekerjaan terputus di sesi baru: `/erp-resume <plan>`. Satu fitur, satu sesi — `/clear` sebelum fitur berikutnya.
4. Mode tim (eksperimental, boros token): hanya untuk plan ukuran L lewat `/erp-team <plan>`; kepemilikan file ditegakkan dari `.claude/erp-team.json`.
5. Superpowers: pakai hanya `test-driven-development` dan `systematic-debugging` (brainstorming/writing-plans digantikan grill-me & erp-plan).

## Stack
- Backend: {{mis. Laravel 12 (PHP 8.4)}} · Frontend: {{mis. Vue 3 + Inertia}} · DB: {{PostgreSQL 17}}
- ORM & migrasi: {{mis. Eloquent, database/migrations}} · Kontrak API: {{shared types | contracts/openapi.yaml | tidak perlu}}

## Perintah
- Dependensi: `docker compose up -d` · Dev: {{...}}
- Test terdampak (senyap): {{mis. php artisan test --compact --filter=<Modul>}}
- Test penuh: {{...}} · Lint: {{...}} · Typecheck/analysis: {{...}}
- Migrasi: buat {{...}} · jalankan {{...}}
- Audit dependency: {{...}}

## PRD, peta & struktur
- PRD (sumber kebenaran kebutuhan, ID mis. PUR-001): `docs/prd/README.md` + `docs/prd/<modul>.md` — ringkasannya disuntikkan di awal setiap sesi; setiap plan yang selesai digabungkan ke sini (`erp-prd update`)
- Peta kode (baca ini dulu, jangan menjelajah repo): `docs/CODEMAP.md`
- Memori agent: `.claude/agent-memory/<agent>/MEMORY.md` — pelajaran per agent (bukan fakta), maks 50 baris, dirawat dengan `/erp-memory`
- Struktur folder: `docs/STRUCTURE.md` (ditegakkan hook lewat `.claude/erp-structure.json`)

## Aturan proyek
- Uang = decimal, tidak pernah float. Dokumen posted tidak diubah; koreksi lewat reversal.
- Setiap query di-scope `tenant_id`; setiap endpoint punya otorisasi.
- Jangan edit migrasi lama. Kontrak API hanya di satu tempat.
- Conventional Commits (`feat(purchasing): ...`).

## Dokumen
PRD `docs/prd/` · plan `docs/plans/` · spesifikasi `docs/specs/` · ERD `docs/design/` · ADR `docs/adr/` · runbook `docs/runbooks/`
