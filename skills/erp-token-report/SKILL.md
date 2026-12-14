---
name: erp-token-report
description: Menampilkan laporan ke mana token habis di proyek ERP (per agent, per tool, file/perintah terbesar, file yang dibaca berulang, ukuran CLAUDE.md) dari log yang dikumpulkan hook kit, plus saran perbaikan. Gunakan saat pengguna berkata "/erp-token-report", "token habis ke mana", "laporan penggunaan token", atau "kenapa boros token".
argument-hint: "[--days N] [--session ID]"
---

# Laporan Penggunaan Token

1. Jalankan dari root repo: `node "${CLAUDE_PLUGIN_ROOT}/hooks/scripts/token-report.mjs" . $ARGUMENTS`
   (Data berasal dari `.claude/erp-usage.jsonl`, dicatat otomatis oleh hook setiap kali tool dipakai. Angka token adalah perkiraan: karakter ÷ 4. Untuk Bash, ukuran yang dicatat adalah output asli sebelum diringkas.)
2. Tampilkan tabel ringkasnya ke pengguna.
3. Beri maksimal 5 saran konkret berdasarkan pola yang terlihat, misalnya:
   - Satu agent mendominasi → periksa apakah ukuran plan (S/M/L) terlalu besar, atau agent itu bisa memakai model lebih murah.
   - Read file besar mendominasi → pastikan `docs/CODEMAP.md` mutakhir; gunakan Grep + offset/limit.
   - Perintah test/build mendominasi → pakai perintah senyap dan test yang terdampak saja (lihat `erp-stack-profiles`).
   - File dibaca berulang oleh agent yang sama → laporkan; hook anti baca ulang mungkin dinonaktifkan untuk agent itu.
   - CLAUDE.md > 100 baris → pindahkan detail ke `docs/`.
4. Jangan menghapus atau mengubah log tanpa diminta. Pastikan `.claude/erp-usage.jsonl` ada di `.gitignore`; jika belum, sarankan menambahkannya (dengan plan, sesuai alur kerja).
