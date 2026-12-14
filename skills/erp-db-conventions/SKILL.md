---
name: erp-db-conventions
description: Konvensi skema database PostgreSQL untuk ERP - penamaan, tipe uang, kolom audit, multi-tenant, soft delete, index, migrasi. Gunakan setiap kali membuat/mengubah tabel, menulis migrasi, atau mereview skema ERP.
---

# Konvensi Database ERP

Ditulis untuk PostgreSQL (disarankan). Untuk MySQL/MariaDB: pakai `DECIMAL`, `DATETIME(6)` UTC, dan InnoDB; tidak ada RLS sehingga filter tenant di ORM wajib. Untuk SQL Server: `DECIMAL`, `DATETIMEOFFSET`; RLS tersedia lewat security policy. Cara menulis migrasi mengikuti ORM di profil stack (`erp-stack-profiles`).

## Penamaan
- Tabel: `snake_case`, jamak, prefiks modul bila perlu agar jelas: `purchase_orders`, `purchase_order_lines`, `inv_stock_moves`.
- Primary key: `id` bertipe UUID v7 (urut waktu, aman diekspos) — atau `bigint identity` + `public_id` UUID jika performa join sangat kritis.
- Foreign key: `<entitas>_id`. Constraint diberi nama eksplisit: `fk_<tabel>_<kolom>`, `uq_<tabel>_<kolom>`, `ix_<tabel>_<kolom>`.

## Tipe data
- Uang: `numeric(18,2)`; harga satuan, kurs, qty pecahan: `numeric(18,4)` atau `numeric(18,6)`. **Tidak ada float/double.**
- Selalu simpan `currency_code` + `exchange_rate` pada dokumen bernilai uang; simpan juga nilai dalam mata uang dasar.
- Tanggal bisnis (tanggal faktur): `date`. Waktu kejadian: `timestamptz` (UTC).
- Status: `text` + CHECK constraint atau enum Postgres; hindari integer ajaib.

## Kolom wajib setiap tabel bisnis
`id, tenant_id, created_at, created_by, updated_at, updated_by` — ditambah `branch_id` untuk data per cabang, `version int` untuk optimistic locking pada dokumen yang bisa diedit bersamaan.

## Multi-tenant
- Default: satu database, kolom `tenant_id` di setiap tabel, difilter otomatis oleh mekanisme ORM (global scope Laravel, query filter EF Core, manager Django, middleware/repository di stack lain). Di PostgreSQL tambahkan **Row Level Security** sebagai lapisan pertahanan kedua (aplikasi set `app.tenant_id` per transaksi).
- Setiap unique constraint bisnis menyertakan `tenant_id` (mis. `uq_invoices_tenant_number`).

## Penghapusan
- Master data: soft delete (`archived_at`) karena direferensikan dokumen lama.
- Dokumen transaksi posted: tidak pernah dihapus; gunakan status `cancelled` + reversal.

## Index
- Index setiap foreign key.
- Index komposit untuk pola daftar: `(tenant_id, status, document_date desc)`.
- Gunakan `EXPLAIN ANALYZE` untuk query laporan; pertimbangkan materialized view/tabel snapshot untuk saldo.

## Migrasi
- Satu migrasi = satu perubahan logis; nama deskriptif berprefiks waktu.
- **Jangan pernah mengedit migrasi yang sudah di-merge/dijalankan** (hook kit akan memblokirnya).
- Perubahan yang merusak: expand → backfill → contract, dalam rilis terpisah.
- Migrasi harus aman dijalankan ulang di CI dari database kosong.
