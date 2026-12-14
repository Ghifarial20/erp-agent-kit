# Mulai dengan erp-agent-kit

Kit ini memberi Claude Code tim development ERP (7 agent) yang bekerja dari BRD/PRD/desain, selalu membuat plan sebelum mengubah kode, dan meminta persetujuan Anda. Pilih satu skenario.

> Ganti `Ghifarial20` dengan akun/organisasi GitHub tempat repo `erp-agent-kit` disimpan.

## Prasyarat (sekali per komputer)
Node.js 18+, Git, VS Code, dan Claude Code CLI:
- macOS/Linux/WSL: `curl -fsSL https://claude.ai/install.sh | bash`
- Windows PowerShell: `irm https://claude.ai/install.ps1 | iex` — dan pasang **Git for Windows** (hook memakai Bash)

Repo private: `gh auth login` lalu `gh auth setup-git`.

## A. Bergabung ke project yang sudah memakai kit
1. `git clone <repo-workspace> erp && cd erp` (workspace multi-repo: clone juga repo backend & frontend ke dalamnya).
2. `code .` → buka terminal VS Code → `claude` → setujui folder dan server MCP.
3. Ketik `/erp-start`.

Tidak ada yang perlu dipasang: kit sudah ikut di repo.

## B. Memulai project ERP baru
1. Buat workspace: `npx github:Ghifarial20/erp-agent-kit template erp` (tambahkan `--single` untuk satu repo).
   Opsional, jika Anda sudah membuat repo template `Ghifarial20/erp-workspace-template`: klik **Use this template** lalu clone.
2. `cd erp && code .` → terminal → `claude`.
3. Ketik `/erp-start` — Claude akan memandu mengisi stack, menyimpan PRD, dan menyiapkan repo.

## C. Memasang kit ke project yang sudah berjalan
1. Dari folder project (untuk multi-repo: folder workspace):
   `npx github:Ghifarial20/erp-agent-kit install .`
2. Commit `.claude/`, `.mcp.json`, `.gitignore`.
3. Buka sesi Claude baru → `/erp-start`.

## Memeriksa & memperbarui
| Perintah | Kegunaan |
|---|---|
| `npx github:Ghifarial20/erp-agent-kit doctor .` | Cek prasyarat & pemasangan; setiap masalah disertai cara memperbaikinya |
| `npx github:Ghifarial20/erp-agent-kit update .` | Perbarui kit (satu orang saja, lalu commit; yang lain `git pull`) |
| `npx github:Ghifarial20/erp-agent-kit#v0.13.1 install .` | Pasang versi tertentu |
| `npx github:Ghifarial20/erp-agent-kit uninstall .` | Lepas kit (memori, PRD, plan, CR tetap) |

Tanpa npx (misalnya offline): clone repo kit, lalu `node erp-agent-kit/cli/erp-kit.mjs <perintah>`.

## Alur kerja sehari-hari
1. Simpan dokumen: `/erp-prd import <file>` lalu `erp-prd baseline 1.0`.
2. Minta fitur: `/erp-feature <deskripsi>` → jawab pertanyaan → balas **setuju** pada plan.
3. Permintaan di luar dokumen → Change Request → balas **setuju / tunda / tolak**.
4. Lanjut esok hari: `/clear` lalu `/erp-resume docs/plans/<file>.md`.
5. Perubahan kecil tanpa perubahan perilaku: tambahkan "langsung kerjakan".

## Pemakaian sehari-hari
Lihat `CATATAN.md` (di project: `docs/erp-agent-kit/CATATAN.md`): aturan penting, balasan yang dikenali kit, arti pesan "Diblokir", dan cara menjalankan aplikasi.

## Jika ada yang tidak jalan
Jalankan `doctor`. Penyebab paling umum: membuka Claude di subfolder (bukan folder project/workspace), Node tidak terbaca, Git Bash belum ada di Windows, atau sesi Claude lama belum ditutup setelah pemasangan.
