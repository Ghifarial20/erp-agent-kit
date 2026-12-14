---
name: erp-scaffold-repo
description: Membuat kerangka repository ERP untuk stack apa pun (Node/TypeScript, Laravel, Django/FastAPI, Go, Spring Boot, .NET, dengan frontend SPA atau server-rendered) beserta CLAUDE.md proyek, docker-compose, dan CI. Gunakan saat pengguna berkata "/erp-scaffold-repo", "buat struktur repo ERP", "setup project ERP baru", atau "inisialisasi repo ERP".
argument-hint: "[nama-repo] [stack, mis. 'laravel + vue' atau 'django + react']"
---

# Scaffold Repository ERP

Argumen: $ARGUMENTS (default nama `erp-platform`).

## 0. Pahami & rencanakan
Jalankan skill `grill-me` (stack, varian repo monorepo/terpisah, database, nama repo, modul awal), lalu tulis ringkasan plan scaffold di chat dan minta persetujuan sebelum membuat file apa pun. Setelah repo jadi, simpan plan itu sebagai `docs/plans/<tanggal>-scaffold.md`.

## 1. Tentukan stack
Jika stack belum disebut, tanyakan ke pengguna dengan pilihan (boleh dikombinasikan):
- **Backend**: Node/TypeScript (NestJS), PHP (Laravel), Python (Django atau FastAPI), Go, Java/Kotlin (Spring Boot), C# (.NET), atau lainnya
- **Frontend**: React/Next.js, Vue/Nuxt, Angular, Svelte, atau server-rendered (Inertia/Livewire, HTMX, Razor)
- **Database**: PostgreSQL (disarankan), MySQL/MariaDB, SQL Server

Lalu load skill `erp-stack-profiles` dan baca profil yang dipilih.

## 2. Buat struktur
1. Pastikan direktori target kosong atau konfirmasi ke pengguna, lalu `git init` (audit struktur membutuhkan git). Cek runtime yang dibutuhkan terpasang (versi dari profil).
2. Buat struktur sesuai `templates/structure.md`, varian yang cocok dengan stack.
3. Gunakan generator resmi stack untuk membuat aplikasinya (mis. `create-next-app`, `@nestjs/cli new`, `composer create-project laravel/laravel`, `django-admin startproject`, `dotnet new webapi`, Spring Initializr, `go mod init`), lalu sesuaikan — jangan menulis seluruh file konfigurasi manual.
4. Salin `templates/CLAUDE.md` ke root repo dan **isi bagian `## Stack` dan `## Perintah` dari profil stack**, termasuk perintah test terdampak versi senyap (ini yang dibaca semua agent, sehingga mereka tidak perlu memuat profil stack lagi). Jaga `CLAUDE.md` di bawah 100 baris — file ini dimuat di setiap sesi dan subagent.
5. Jika pengguna punya PRD, jalankan `erp-prd import` (atau buat `docs/prd/README.md` kosong dari template bila belum ada). Jalankan skill `erp-codemap init` setelah kerangka jadi, sehingga `docs/CODEMAP.md` tersedia sejak awal. Lalu load skill `erp-file-structure` dan jalankan mode `init`: tulis `docs/STRUCTURE.md` dari pohon stack yang dipilih, salin contoh aturan yang cocok ke `.claude/erp-structure.json`, dan isi bagian `## Peta & struktur` di `CLAUDE.md`. Buat juga folder modul `core` dan satu modul contoh kosong agar pola terlihat.
6. Buat `docker-compose.yml` (database pilihan + mailpit), `.env.example`, `.gitignore` sesuai stack (tambahkan `.claude/erp-usage.jsonl`), `.editorconfig`, dan CI (`.github/workflows/ci.yml`) dengan langkah dari profil: install → lint → static analysis → audit struktur → test dengan service DB → build.
7. Buat `docs/adr/0001-stack-dan-struktur-repo.md` (format ADR: Konteks, Keputusan, Konsekuensi).
8. Jalankan lint, test, build kosong, dan `/erp-file-structure audit` untuk memastikan kerangka hijau dan sesuai struktur.
9. Commit awal `chore: scaffold erp`. Jangan push tanpa izin pengguna.

## Varian workspace (frontend & backend di repo terpisah)
Gunakan bila pengguna memilih repo terpisah. Hasilnya satu folder workspace tempat Claude Code dibuka (satu lead untuk kedua repo):
1. Buat folder workspace (default `erp/`) dan `git init` di dalamnya. Salin `templates/workspace/CLAUDE.md`, `templates/workspace/erp-workspace.json` → `.claude/erp-workspace.json`, dan `templates/workspace/gitignore` → `.gitignore`. Sesuaikan nama folder repo, URL remote, path kontrak, dan perintah generate klien.
2. Buat `erp-backend/` dan `erp-frontend/` di dalam workspace, masing-masing dengan langkah 1–9 di atas (repo git sendiri, `CLAUDE.md` berisi Stack & Perintah repo itu, `.claude/erp-structure.json`, CI, docker-compose sendiri). Jika repo sudah ada di remote, clone saja ke dalam workspace.
3. Backend: kontrak di `contracts/openapi.yaml` (atau digenerate dari kode). Frontend: skrip `api:generate` (mis. `openapi-typescript` atau `orval`) yang membaca `../erp-backend/contracts/openapi.yaml` saat dev dan URL/artefak kontrak di CI; output ke `src/api/generated/`.
4. PRD dan plan hanya di workspace (`docs/prd/`, `docs/plans/`). `docs/CODEMAP.md` workspace berisi indeks yang menunjuk ke `erp-backend/docs/CODEMAP.md` dan `erp-frontend/docs/CODEMAP.md`.
5. Commit awal di ketiga repo (workspace, backend, frontend). Jangan push tanpa izin.
