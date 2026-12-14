---
name: erp-security-checklist
description: Checklist keamanan untuk aplikasi ERP - autentikasi, RBAC, isolasi tenant, audit trail, data pribadi (UU PDP), OWASP Top 10, dan keamanan transaksi keuangan. Gunakan saat mendesain auth/permission, sebelum merge fitur, atau saat diminta "cek keamanan", "security review", "audit keamanan".
---

# Checklist Keamanan ERP

Tandai setiap item: ✅ aman / ❌ masalah / N/A.

## Autentikasi & sesi
- [ ] Password di-hash dengan argon2id/bcrypt; kebijakan panjang minimum; rate limit + lockout login.
- [ ] MFA tersedia (wajib untuk admin dan peran keuangan).
- [ ] Token di cookie `httpOnly; Secure; SameSite`; access token berumur pendek + refresh token rotasi.
- [ ] Logout dan reset password mencabut sesi lain.

## Otorisasi
- [ ] RBAC berbasis permission granular (`purchase_order.approve`), bukan cek nama role di kode.
- [ ] Setiap endpoint punya guard permission; default **deny**.
- [ ] Setiap query di-scope ke `tenant_id` (dan cabang bila relevan) — uji akses ID milik tenant lain (IDOR).
- [ ] Segregation of duties: pembuat dokumen tidak bisa meng-approve dokumennya sendiri; batas nominal approval.
- [ ] Field yang tidak boleh diubah klien (status, total, tenant_id, created_by) diabaikan dari input (anti mass-assignment).

## Integritas transaksi
- [ ] Dokumen posted tidak bisa diubah lewat API mana pun.
- [ ] Total dihitung ulang di server, tidak dipercaya dari klien.
- [ ] Posting idempoten; race condition pada stok/saldo ditangani dengan lock/constraint.
- [ ] Periode tertutup menolak posting baru.

## Audit trail
- [ ] Setiap create/update/delete/approve/post tercatat: user, waktu, IP, nilai sebelum/sesudah.
- [ ] Tabel audit append-only (tidak bisa diubah oleh role aplikasi).

## Input & output
- [ ] Validasi semua input dengan mekanisme validasi framework (DTO, Form Request, Serializer/Pydantic, Bean Validation, FluentValidation); query terparameterisasi (tanpa string concat SQL).
- [ ] Upload file: validasi tipe & ukuran, simpan di object storage, bukan folder publik; scan bila memungkinkan.
- [ ] Ekspor/impor Excel aman dari CSV/formula injection (prefix `'` pada sel diawali `= + - @`).
- [ ] Pesan error tidak membocorkan stack trace/SQL.

## Data pribadi & rahasia (UU PDP)
- [ ] NIK, NPWP, rekening, gaji dienkripsi at-rest atau minimal dibatasi aksesnya dan di-mask di UI/log.
- [ ] Tidak ada rahasia di repo; `.env` di `.gitignore`; secret scanning aktif di CI.
- [ ] Log tidak mencatat password, token, atau data pribadi penuh.

## Infrastruktur
- [ ] HTTPS everywhere, HSTS, header keamanan (CSP, X-Frame-Options), CORS ketat.
- [ ] Dependency diaudit di CI dengan tool stack (lihat `erp-stack-profiles`), plus Dependabot/Renovate.
- [ ] Backup terenkripsi + uji restore berkala; akses DB produksi dibatasi.
