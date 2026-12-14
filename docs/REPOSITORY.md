# Saran Repository untuk Proyek ERP

## 1. Repo yang dibuat

| Repo | Isi | Visibilitas |
|---|---|---|
| `erp-platform` | Kode aplikasi ERP (monorepo: web + api + packages + docs) | Private |
| `erp-agent-kit` | Kit ini — agar seluruh tim/mesin memakai agent yang sama dan versinya terlacak | Private |
| `erp-infra` *(nanti)* | IaC/Terraform, konfigurasi server, secret template — dipisah karena akses lebih terbatas | Private |

## 2. Monorepo vs repo terpisah frontend/backend

**Rekomendasi: monorepo** selama tim < ~10 orang dan backend hanya dikonsumsi oleh frontend sendiri — berlaku untuk stack apa pun. Tool-nya mengikuti stack: Turborepo/Nx jika web & api sama-sama JS/TS; folder `apps/api` + `apps/web` dengan `Makefile`/`justfile` jika stack campuran (mis. Laravel + Vue, Django + React, .NET + Angular).

| | Monorepo | Repo terpisah |
|---|---|---|
| Kontrak API | Satu sumber (shared types atau `contracts/openapi.yaml`); perubahan API & UI dalam satu PR | Harus publish paket/OpenAPI, rawan tidak sinkron |
| Bekerja dengan AI agent | Agent melihat backend & frontend sekaligus → lebih sedikit tebakan | Agent harus membuka dua repo |
| CI | Path filter: hanya aplikasi yang berubah yang di-build | Lebih sederhana per repo |
| Kapan pilih ini | Default untuk ERP baru | Tim terpisah besar, atau API dipakai banyak klien eksternal/mobile |

Monorepo tetap bisa di-deploy terpisah (web dan api punya Dockerfile sendiri). Untuk stack server-rendered (Laravel+Inertia/Livewire, Django+HTMX, Razor) pertanyaan ini tidak relevan: cukup satu aplikasi.

## 3. Memilih stack

Kit ini mendukung semua kombinasi di bawah. Pilih berdasarkan keahlian tim — stack yang dikuasai tim selalu lebih cepat dan aman daripada stack "terbaik" yang asing.

| Backend | Kekuatan untuk ERP | Pasangan frontend yang umum |
|---|---|---|
| Node/TypeScript (NestJS) | Satu bahasa dengan frontend, tipe bersama, ekosistem besar | Next.js, Nuxt, Angular |
| PHP (Laravel) | Paling cepat untuk CRUD + admin; ekosistem permission & audit matang | Inertia (Vue/React), Livewire |
| Python (Django) | Admin bawaan, ORM matang, cocok jika ada analitik/ML | React, HTMX |
| Python (FastAPI) | API ringan & cepat, tipe dengan Pydantic | React, Vue |
| Go | Performa & konsumsi memori rendah, deploy satu binary | React, Svelte |
| Java/Kotlin (Spring Boot) | Standar enterprise, transaksi & modularitas (Spring Modulith) kuat | Angular, React |
| C# (.NET) | Performa tinggi, EF Core matang, cocok di lingkungan Microsoft | Angular, Blazor, React |

Yang **sama di semua stack**:
- **Database**: PostgreSQL (transaksi ACID, `NUMERIC`, Row Level Security). MySQL/SQL Server bisa, dengan catatan di `erp-db-conventions`.
- **Arsitektur**: *modular monolith* — satu aplikasi backend dengan batas modul tegas. Jangan mulai dengan microservices.
- **E2E**: Playwright.
- **Antrian & cache** (saat perlu): Redis atau antrian berbasis Postgres, dengan library job dari profil stack.

Setelah memilih, catat di bagian `## Stack` pada `CLAUDE.md` (otomatis lewat `/erp-scaffold-repo`) dan di `docs/adr/0001-stack-dan-struktur-repo.md`.

## 4. Struktur folder
Lihat `skills/erp-scaffold-repo/templates/structure.md` (Varian A: API + web terpisah, Varian B: server-rendered) — skill `/erp-scaffold-repo` membuatnya otomatis sesuai stack.

## 5. Konvensi Git
- Branch: `main` (selalu bisa deploy), `feat/<modul>-<fitur>`, `fix/...`, `chore/...`. Trunk-based dengan PR kecil.
- Commit: Conventional Commits dengan scope modul — `feat(purchasing): approval PO dua level`.
- Proteksi `main`: wajib PR, CI hijau, minimal 1 review (boleh `code-reviewer` + review manusia).
- Rilis: tag semver (`v0.3.0`) + CHANGELOG otomatis (changesets/release-please).

## 6. File penting di root repo
`CLAUDE.md` (instruksi proyek untuk agent), `README.md`, `.env.example`, `docker-compose.yml`, `.github/workflows/ci.yml`, `.github/pull_request_template.md`, `CODEOWNERS`, `docs/adr/`.

## 7. Roadmap bertahap
1. Fondasi: auth, tenant, RBAC, audit log, penomoran dokumen
2. Master data + Chart of Accounts
3. Akuntansi umum (jurnal, periode, buku besar)
4. Pembelian + persediaan
5. Penjualan
6. Kas & bank
7. Laporan & dashboard
8. Modul lanjutan (produksi, aset, HR/payroll)

Setiap fase = beberapa kali `/erp-feature`, dan setiap fase harus bisa dipakai sebelum lanjut.
