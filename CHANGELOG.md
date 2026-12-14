# Changelog

Format: satu bagian per versi, terbaru di atas. Setiap rilis diberi tag git `v<versi>` sehingga bisa dipasang dengan `npx github:Ghifarial20/erp-agent-kit#v<versi> install <folder>`.

## [0.13.1] - 2026-12-14
### Ditambahkan
- `CATATAN.md`: pegangan pemakaian sehari-hari (aturan penting, perintah, balasan yang dikenali, arti pesan "Diblokir", menjalankan frontend + backend, lokasi dokumen, larangan, pemecahan masalah). Disalin `install` ke `docs/erp-agent-kit/` dan ikut di workspace dari `template`; dirujuk `/erp-start`.
- CATATAN.md memuat "Pasang dalam 3 langkah"; placeholder `<org>` diganti `Ghifarial20`.

## [0.13.0] - 2026-12-14
### Ditambahkan
- CLI `erp-kit` (`install`, `update`, `doctor`, `uninstall`, `template`, `version`), dapat dijalankan langsung dari GitHub dengan `npx github:Ghifarial20/erp-agent-kit` tanpa unduh/ekstrak.
- `doctor`: memeriksa Node, Git, Claude Code, GitHub CLI, Git Bash (Windows), pemasangan kit, memori, gerbang plan (uji langsung), CLAUDE.md, workspace, dan PRD — lengkap dengan cara memperbaikinya.
- Manifest `.claude/erp-kit.json` agar update/uninstall hanya menyentuh file kit.
- Perintah `template` untuk membuat workspace ERP siap pakai (bisa dijadikan GitHub template repository).
- Skill `/erp-start` untuk orang baru: menjalankan doctor, menjelaskan alur kerja, dan menawarkan langkah berikutnya.
- `MULAI.md`: panduan satu halaman.
- Uji otomatis (`npm test`) untuk semua hook dan CLI, serta GitHub Actions.
### Diubah
- `install.mjs` terpisah digantikan CLI; repo ini sekarang satu-satunya sumber untuk mode plugin dan mode project.

## [0.12.0] - 2026-12-14
### Ditambahkan
- Change control: skill `/erp-change`, Change Request di `docs/changes/`, keputusan "setuju/tunda/tolak" dicatat hook, PRD wajib diperbarui sebelum kode, plan wajib merujuk ID PRD/CR, baseline PRD, log "tanpa plan" dan hotfix.

## [0.11.0] - 2026-12-14
### Ditambahkan
- Memori per agent (`memory: project`) dengan hook `memory-guard` (kepemilikan, agent hanya-baca, batas 50 baris, tolak rahasia) dan skill `/erp-memory`.

## [0.10.0] - 2026-12-12
### Ditambahkan
- Mode workspace multi-repo (frontend & backend terpisah, satu lead), pengingat sinkron kontrak API, codemap per repo.

## [0.9.0] - 2026-12-12
### Ditambahkan
- Mode tim opsional (agent teams) dengan manifest kepemilikan file dan hook `team-guard`.

## [0.8.0] - 2026-12-11
### Ditambahkan
- PRD lintas sesi (`/erp-prd`) dan ringkasan PRD otomatis di awal sesi.

## [0.7.0] - 2026-12-11
### Ditambahkan
- 12 penghemat token: output test diringkas, CODEMAP, ukuran plan S/M/L, model per agent, laporan serah-terima, blokir bacaan mahal, `/erp-resume`, diff terfilter, `/erp-token-report`.

## [0.6.0] - 2026-12-09
### Ditambahkan
- Alur `grill-me` → `erp-plan` → persetujuan, gerbang plan, aturan tanpa asumsi.

## [0.5.0] - 2026-12-09
### Ditambahkan
- Anti baca ulang untuk agent development.

## [0.4.0] - 2026-12-09
### Ditambahkan
- Penegak struktur file per stack.

## [0.3.0] - 2026-12-09
### Ditambahkan
- Profil stack (stack-agnostic).

## [0.2.0] - 2026-12-09
### Diubah
- Cakupan dipersempit ke development, security, testing, deployment (7 agent).

## [0.1.0] - 2026-12-09
### Ditambahkan
- Rilis awal.
