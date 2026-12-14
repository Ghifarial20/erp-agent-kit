# Struktur Repository ERP

Ini gambaran level repo. Pohon detail per stack (letak modul, lapisan, test) ada di skill `erp-file-structure` (`references/trees.md`).

Konsep yang sama berlaku di semua stack: aplikasi terpisah untuk API dan web (kecuali server-rendered), modul ERP dengan batas yang jelas, kontrak API, dokumentasi, dan CI.

## Varian A — Backend & frontend terpisah dalam satu monorepo (paling umum)

```
erp-platform/
├── apps/
│   ├── api/                 # backend: NestJS | Laravel | Django/FastAPI | Go | Spring Boot | .NET
│   │   └── <src>/modules/   # satu folder per modul ERP (lihat profil stack untuk nama lapisan)
│   │       ├── core/        # auth, rbac, tenant, audit-log, numbering, posting
│   │       ├── master-data/
│   │       ├── accounting/
│   │       ├── purchasing/
│   │       ├── inventory/
│   │       └── sales/
│   └── web/                 # frontend: Next.js | Nuxt | Angular | SvelteKit
│       └── e2e/             # Playwright
├── contracts/
│   └── openapi.yaml         # kontrak API jika bahasa backend ≠ frontend (klien web digenerate dari sini)
├── packages/                # hanya jika ada kode bersama di ekosistem yang sama (mis. shared types TS, ui kit)
├── docs/
│   ├── adr/
│   ├── specs/<modul>/       # spesifikasi & acceptance criteria
│   ├── design/<modul>/      # ERD dari database-architect, mockup bila ada
│   ├── runbooks/            # backup/restore, deploy, insiden
│   └── glossary.md
├── .github/workflows/       # ci-api.yml, ci-web.yml (path filter per aplikasi)
├── docker-compose.yml
├── .env.example
└── CLAUDE.md
```

Tool monorepo: Turborepo/Nx (jika web & api sama-sama JS/TS), atau cukup folder + `Makefile`/`justfile` untuk stack campuran.

## Varian B — Server-rendered (Laravel+Inertia/Livewire, Django+HTMX, ASP.NET Razor)

```
erp-platform/
├── <struktur bawaan framework>   # app/, routes/, resources/ (Laravel) | <app per modul>/ (Django) | src/ (.NET)
├── modules atau domain/          # satu folder/app per modul ERP
├── tests/ dan e2e/
├── docs/ (sama seperti Varian A)
├── .github/workflows/ci.yml
├── docker-compose.yml
├── .env.example
└── CLAUDE.md
```

## Aturan dependensi (semua varian)
- Modul hanya saling memanggil lewat service publik atau event; tidak query tabel modul lain langsung.
- Kontrak API punya satu sumber kebenaran (shared types atau OpenAPI), tidak diduplikasi dengan tangan.
- Logika bisnis tidak berada di controller/view/template.
