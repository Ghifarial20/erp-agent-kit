---
name: erp-stack-profiles
description: Mendeteksi tech stack repo ERP dan memuat profil stack yang sesuai (perintah lint/test/migrasi, pola transaksi DB, tipe decimal, RBAC, framework test) untuk Node/TypeScript, PHP/Laravel, Python/Django/FastAPI, Go, Java/Spring Boot, .NET, serta frontend React/Next, Vue/Nuxt, Angular, Svelte, dan server-rendered. Gunakan di awal setiap tugas development, security, testing, atau deployment ERP, atau saat ditanya "stack apa yang dipakai", "ganti stack", "pilih stack ERP".
---

# Profil Stack ERP

Semua agent kit ini bersifat stack-agnostic. Aturan ERP (uang decimal, transaksi DB, audit log, isolasi tenant, dokumen posted tidak diedit) **sama di semua stack**; yang berbeda hanya cara mewujudkannya.

## 1. Tentukan stack (urutan prioritas)
1. Bagian `## Stack` di `CLAUDE.md` repo — sumber kebenaran utama.
2. Jika tidak ada, deteksi dari file di repo:

| File penanda | Stack backend | Referensi |
|---|---|---|
| `package.json` dengan `@nestjs/*`, `express`, `fastify`, `hono` | Node.js / TypeScript | `references/node-typescript.md` |
| `composer.json` dengan `laravel/framework` | PHP / Laravel | `references/php-laravel.md` |
| `pyproject.toml`/`requirements.txt` dengan `django` atau `fastapi` | Python | `references/python.md` |
| `go.mod` | Go | `references/go.md` |
| `pom.xml`/`build.gradle*` dengan `spring-boot` | Java / Kotlin Spring Boot | `references/java-spring.md` |
| `*.csproj`/`*.sln` | C# / .NET | `references/dotnet.md` |

Frontend: deteksi `next`, `react`, `vue`/`nuxt`, `@angular/core`, `svelte`/`@sveltejs/kit` di `package.json`, atau template server-side (Blade/Livewire/Inertia, Django templates/HTMX, Razor/Blazor) → `references/frontend.md`.

3. Repo kosong atau stack tidak jelas → **tanyakan ke pengguna**; jangan memilih diam-diam. Setelah dijawab, tulis bagian `## Stack` di `CLAUDE.md`.
4. Monorepo campuran (mis. Laravel API + Next.js web) → muat satu profil backend dan `frontend.md`.

## 2. Muat profil
Jika bagian `## Stack` dan `## Perintah` di `CLAUDE.md` sudah memuat yang Anda butuhkan, **jangan memuat profil** — itu sudah cukup dan lebih hemat. Selain itu, baca **hanya** file referensi yang relevan. Setiap profil berisi: perintah (install, dev, lint, typecheck, test, migrasi, serta versi **hemat output** untuk test terdampak), struktur modul, cara transaksi DB & locking, tipe decimal, validasi input, RBAC, audit log, framework test, perintah audit dependency, dan baseline CI/Docker.

## 3. Kontrak API lintas stack
- Backend & frontend sama-sama TypeScript → tipe/skema Zod bersama di `packages/shared`.
- Bahasa berbeda → **OpenAPI** (`contracts/openapi.yaml` atau digenerate dari kode) sebagai kontrak, dan klien frontend digenerate (mis. `openapi-typescript`, `orval`). Jangan menulis tipe tangan yang menduplikasi API.
- Server-rendered (Blade, Django templates, Razor) → tidak perlu kontrak terpisah; validasi tetap di server.

## 4. Stack yang tidak ada di daftar
Jika repo memakai stack lain (Rails, Elixir/Phoenix, Rust, dll.): identifikasi padanan untuk setiap baris di `references/_template.md`, tunjukkan ke pengguna, lalu simpan sebagai bagian `## Stack` di `CLAUDE.md` agar konsisten untuk tugas berikutnya.
