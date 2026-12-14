---
name: erp-codemap
description: Membuat dan memperbarui docs/CODEMAP.md — peta ringkas repo ERP per modul (file utama, endpoint, tabel, service publik, event) — supaya agent membaca peta dulu dan hanya membuka file yang perlu, bukan menjelajahi repo. Gunakan dengan "/erp-codemap init", "/erp-codemap update <modul>", di akhir setiap plan yang selesai, atau saat ditanya "di mana kode untuk ...".
argument-hint: "[init | update <modul> | <pertanyaan letak kode>]"
---

# Peta Kode ERP

Argumen: $ARGUMENTS

`docs/CODEMAP.md` adalah pintu masuk semua agent. Isinya harus **ringkas**: target ≤ 40 baris per modul, tanpa potongan kode. Gunakan format `templates/CODEMAP.md`.

## Membaca (semua agent)
1. Baca `docs/CODEMAP.md` sekali di awal tugas.
2. Buka hanya file yang disebut peta untuk modul yang dikerjakan. Untuk hal yang tidak ada di peta, cari dengan Grep/Glob — jangan menjelajah folder satu per satu.
3. Jika peta jelas usang (file yang disebut tidak ada), laporkan ke orkestrator agar diperbarui di akhir tugas; jangan memperbaikinya di tengah tugas lain.

## `init`
1. Jalankan `node "${CLAUDE_PLUGIN_ROOT}/skills/erp-codemap/scripts/codemap-scan.mjs"` dari root repo. Skrip mencetak daftar file per folder modul beserta jumlah barisnya **tanpa membuka isi file** — bahan utama peta.
2. Untuk mengisi endpoint, tabel, dan service publik, gunakan Grep yang terarah (mis. dekorator/route, nama tabel di migrasi), bukan membaca file utuh.
3. Tulis `docs/CODEMAP.md` mengikuti template. Pastikan bagian `## Peta & struktur` di `CLAUDE.md` menunjuk ke file ini.

## Workspace multi-repo
Jika ada `.claude/erp-workspace.json`: skrip `init` memindai setiap repo. Tulis peta per repo di `<repo>/docs/CODEMAP.md` (ikut ter-commit di repo itu) dan indeks singkat di `docs/CODEMAP.md` workspace: daftar repo, perannya, dan per modul baris "backend: `<path>` · frontend: `<path>`". Agent membaca indeks dulu, lalu hanya peta repo yang dikerjakan.

## `update <modul>`
Dipanggil di akhir setiap plan yang selesai (skill `erp-plan` langkah 5). Perbarui **hanya** bagian modul yang disentuh plan, dari data yang sudah ada di laporan agent (file dibuat/diubah, endpoint, tabel) — tanpa membaca ulang kode. Ganti baris yang usang; jangan menambah riwayat.

## Pertanyaan letak kode
Jawab dari peta. Jika peta tidak cukup, Grep terarah, lalu sarankan `update` bila peta ternyata kurang.
