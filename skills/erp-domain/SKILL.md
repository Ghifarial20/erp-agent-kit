---
name: erp-domain
description: Pengetahuan domain ERP - daftar modul, alur dokumen (procure-to-pay, order-to-cash, inventory, produksi, HR/payroll), status dokumen, dan jurnal akuntansi yang terbentuk. Gunakan saat merancang, menspesifikasikan, atau mereview modul ERP, atau saat ditanya "alur purchasing", "jurnal saat invoice", "modul apa saja di ERP", "urutan membangun ERP".
---

# Domain ERP

## Modul inti & urutan pembangunan yang disarankan
Bangun bertahap; setiap fase harus bisa dipakai sendiri.

| Fase | Modul | Alasan urutan |
|---|---|---|
| 0 | Fondasi: tenant/perusahaan, cabang, user, role & permission (RBAC), audit log, penomoran dokumen, master mata uang & pajak | Semua modul bergantung padanya |
| 1 | Master data: produk/item, satuan & konversi, gudang, customer, supplier, Chart of Accounts | Dokumen transaksi butuh master |
| 2 | Akuntansi umum (GL): jurnal manual, periode, buku besar, neraca saldo | Tulang punggung — modul lain memposting ke sini |
| 3 | Pembelian (P2P) + Persediaan | Alur stok masuk & hutang |
| 4 | Penjualan (O2C) | Alur stok keluar & piutang |
| 5 | Kas & bank, pembayaran, rekonsiliasi | Menutup siklus hutang/piutang |
| 6 | Laporan keuangan & dashboard | Butuh data dari fase 2–5 |
| 7+ | Produksi/MRP, Aset tetap, HR & Payroll, CRM, POS | Sesuai kebutuhan bisnis |

## Alur dokumen
**Procure-to-Pay:** Purchase Request → (approval) → Purchase Order → Goods Receipt → Vendor Bill → Payment
**Order-to-Cash:** Quotation → Sales Order → Delivery Order → Customer Invoice → Receipt
**Inventory:** Stock Transfer, Stock Adjustment, Stock Opname

Status umum dokumen: `draft → submitted → approved → posted → (partially_)closed`, plus `cancelled`. Dokumen `posted` tidak diedit; koreksi lewat reversal/retur.

## Prinsip desain
- Setiap event bernilai uang menghasilkan jurnal otomatis lewat satu service posting (`PostingService`), bukan ditulis tersebar di tiap modul.
- Modul berkomunikasi lewat service publik atau domain event (`GoodsReceived`, `InvoicePosted`), bukan query lintas tabel modul lain.
- Stok dicatat sebagai **ledger pergerakan** (stock_moves); saldo = agregasi/snapshot, bukan satu kolom `qty` yang di-update.
- Tarif pajak dan kebijakan disimpan sebagai konfigurasi dengan tanggal berlaku.

## Referensi detail
- Jurnal otomatis per event: `references/journal-entries.md`
- Glosarium istilah Indonesia–Inggris: `references/glossary.md`

Tabel jurnal di sini adalah titik awal teknis. Tarif pajak dan kebijakan akuntansi harus dikonfirmasi ke akuntan/konsultan pajak perusahaan dan disimpan sebagai konfigurasi, bukan hardcode.
