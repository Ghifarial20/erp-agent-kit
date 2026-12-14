# Peta Kode

Diperbarui: {{YYYY-MM-DD}} · Stack: {{lihat CLAUDE.md}} · Struktur lengkap: `docs/STRUCTURE.md`

## Fondasi (core)
- Auth & sesi: `{{path}}`
- RBAC / permission: `{{path}}` — daftar permission: `{{path}}`
- Tenant/cabang scope: `{{path}}`
- Audit log: `{{path}}`
- Penomoran dokumen: `{{path}}`
- Posting jurnal: `{{path}}`

## Modul: {{purchasing}}
- Folder: `{{path}}/`
- Entitas/tabel: {{purchase_orders, purchase_order_lines}} — migrasi terakhir: `{{file}}`
- Endpoint: {{GET/POST /api/purchase-orders, POST /api/purchase-orders/{id}/approve}}
- Service publik (dipakai modul lain): {{PurchaseOrderService.approve()}}
- Event: {{PurchaseOrderApproved}}
- Layar frontend: `{{path}}`
- Test: `{{path}}`
- Catatan: {{aturan penting yang sering dilupakan, maks 2 baris}}

<!-- Ulangi bagian "Modul" untuk setiap modul. Target ≤ 40 baris per modul. Tanpa potongan kode. -->
