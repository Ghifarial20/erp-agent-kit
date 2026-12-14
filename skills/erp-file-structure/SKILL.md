---
name: erp-file-structure
description: Aturan struktur file & folder ERP per stack (letak modul, lapisan, test, migrasi, kontrak API, dokumentasi, penamaan) dan cara menegakkannya dengan docs/STRUCTURE.md + .claude/erp-structure.json. Gunakan sebelum membuat file baru di repo ERP, saat membuat/mengubah struktur repo, saat ditanya "file ini taruh di mana", "struktur folder modul", atau saat pengguna menjalankan "/erp-file-structure audit".
argument-hint: "[audit | init | <pertanyaan letak file>]"
---

# Struktur File ERP

Argumen: $ARGUMENTS

## Sumber kebenaran di repo
1. `docs/STRUCTURE.md` — pohon folder + penjelasan untuk manusia dan agent.
2. `.claude/erp-structure.json` — versi yang bisa diperiksa mesin. Hook kit memblokir pembuatan **file baru** di luar pola `allowed` atau yang cocok dengan `forbidden`. Jika file ini tidak ada, hook tidak aktif.
3. Bagian `## Peta & struktur` di `CLAUDE.md` — ringkasan singkat yang menunjuk ke `docs/STRUCTURE.md`.

Jika ketiganya belum ada: load skill `erp-stack-profiles` untuk tahu stack, ambil pohon yang sesuai dari `references/trees.md`, dan jalankan mode `init`.

## Prinsip yang sama di semua stack
- **Satu modul ERP = satu folder** (`purchasing`, `inventory`, `sales`, `accounting`, `master-data`), dengan fondasi bersama di `core` (auth, rbac, tenant, audit-log, numbering, posting). Jangan mengelompokkan berdasarkan jenis file di level atas (semua controller di satu folder) untuk kode bisnis baru, kecuali framework mewajibkannya.
- Lapisan di dalam modul: handler/controller → service/action → repository/data access → model/entity, plus DTO/validasi, event, dan test. Nama lapisan mengikuti idiom stack (lihat `references/trees.md`).
- Test berada di samping kode (`*.spec.ts`, `*_test.go`) atau di pohon test yang mencerminkan struktur modul (`tests/Feature/Purchasing/`, `src/test/java/.../purchasing/`), sesuai konvensi stack.
- Migrasi hanya di folder migrasi bawaan ORM. Kontrak API di satu tempat. Dokumentasi di `docs/`.
- Penamaan: folder & file mengikuti konvensi bahasa (kebab-case di TS, snake_case di Python/Go, PascalCase di PHP/C#/Java untuk kelas). Nama modul dalam bahasa Inggris (lihat glosarium di `erp-domain`).
- Tidak ada folder sampah: `utils/`, `helpers/`, `misc/` di level atas hanya untuk kode yang benar-benar lintas modul.

## Mode `init`
1. Tentukan stack dan varian repo (monorepo, repo backend saja, repo frontend saja, atau server-rendered).
2. Tulis `docs/STRUCTURE.md` dari pohon di `references/trees.md`, disesuaikan dengan nama repo.
3. Salin contoh yang paling cocok dari `examples/*.json` ke `.claude/erp-structure.json` dan sesuaikan.
4. Tambahkan bagian `## Peta & struktur` di `CLAUDE.md`.
5. Jalankan mode `audit` untuk memastikan file yang sudah ada sesuai; laporkan perbedaannya ke pengguna sebelum memindahkan apa pun.

## Mode `audit`
Di workspace multi-repo, audit dijalankan per repo (aturan struktur ada di `.claude/erp-structure.json` masing-masing repo); hook sudah memilih aturan sesuai repo tempat file berada.

Jalankan `node "${CLAUDE_PLUGIN_ROOT}/hooks/scripts/check-structure.mjs" --audit` dari root repo. Skrip memeriksa semua file yang dilacak git terhadap `.claude/erp-structure.json`. Laporkan hasilnya dikelompokkan per folder, dengan saran lokasi yang benar. **Jangan memindahkan file tanpa persetujuan pengguna** — pemindahan bisa merusak import/namespace dan riwayat git.

## Saat menambah lokasi baru
Jika fitur benar-benar butuh folder yang belum ada di aturan (mis. modul baru `manufacturing`), cukup ikuti pola modul yang sudah ada — pola `*` di aturan biasanya sudah mencakupnya. Jika butuh jenis lokasi yang benar-benar baru, jelaskan alasannya ke pengguna, dan setelah disetujui perbarui `docs/STRUCTURE.md` dan `.claude/erp-structure.json` dalam commit yang sama.

## Format `.claude/erp-structure.json`
```json
{
  "allowed": ["glob", "..."],
  "forbidden": [{ "pattern": "glob", "reason": "penjelasan + lokasi yang benar" }],
  "generated": ["glob folder hasil generator — diblokir jika ditulis manual, dilewati saat audit"],
  "ignore": ["glob yang tidak pernah diperiksa"]
}
```
Glob relatif terhadap root repo: `*` = satu segmen nama, `**` = nol atau lebih folder, `?` = satu karakter. Urutan pemeriksaan: `ignore` → `generated` → `forbidden` → `allowed`.
