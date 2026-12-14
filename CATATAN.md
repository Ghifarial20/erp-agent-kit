# Catatan untuk pengguna erp-agent-kit

Pegangan harian untuk bekerja dengan tim agent ERP di Claude Code. Detail pemasangan dan skenario lain: `MULAI.md`.

## Pasang dalam 3 langkah (repo yang sudah ada)
1. Prasyarat sekali per komputer: Node.js 18+, Git, Claude Code CLI (Windows: juga Git for Windows).
2. Dari folder repo/workspace Anda: `npx github:Ghifarial20/erp-agent-kit install .`
   (tanpa internet ke GitHub: `node /path/ke/erp-agent-kit/cli/erp-kit.mjs install .`)
3. Commit `.claude/`, `.mcp.json`, `.gitignore`, `docs/erp-agent-kit/` → buka sesi Claude **baru** di folder itu → `/erp-start`.

Cek kapan saja: `npx github:Ghifarial20/erp-agent-kit doctor .`

## 5 aturan penting
1. **Buka Claude dari folder project/workspace** (yang berisi `CLAUDE.md` dan `.claude/`), bukan dari `erp-backend/` atau `erp-frontend/`. Di subfolder, agent dan pengaman kit tidak aktif.
2. **Mulai sesi baru setelah memasang, memperbarui kit, atau `git pull`** yang mengubah `.claude/`. Sesi lama tidak membaca perubahan itu.
3. **Dokumen dulu, kode kemudian.** Simpan BRD/PRD/desain di `docs/prd/` sebelum development. Permintaan di luar dokumen menjadi Change Request (CR).
4. **Tidak ada kode yang berubah sebelum Anda membalas "setuju".** Baca plan di `docs/plans/` sebelum menyetujui.
5. **Satu fitur, satu sesi.** Setelah fitur selesai: `/clear`. Melanjutkan pekerjaan yang terputus: `/erp-resume docs/plans/<file>.md`.

## Memulai sesi
```bash
cd ~/projects/erp      # folder workspace
code .                 # buka di VS Code, lalu terminal: Ctrl+`
claude
```
Pertama kali: setujui (trust) folder dan server MCP, lalu ketik `/erp-start`.

## Perintah harian
| Mau apa | Ketik |
|---|---|
| Orientasi / cek kesiapan | `/erp-start` |
| Simpan dokumen kebutuhan | `/erp-prd import <file>` lalu `erp-prd baseline 1.0` |
| Kerjakan fitur dari PRD | `/erp-feature <fitur>` |
| Permintaan di luar dokumen | jelaskan saja; Claude membuat CR. Daftar CR tertunda: `/erp-change backlog` |
| Lanjutkan plan | `/erp-resume docs/plans/<file>.md` |
| Satu agent saja | `pakai security-auditor untuk cek modul <modul>` |
| Lihat/rapikan memori agent | `/erp-memory` |
| Cek struktur folder | `/erp-file-structure audit` |
| Pemakaian token | `/erp-token-report` |
| Laporan perubahan untuk pemilik dokumen | `/erp-change report` |

## Balasan yang dikenali kit
| Balasan Anda | Artinya |
|---|---|
| `setuju`, `lanjut`, `oke` | Menyetujui plan yang menunggu (dan CR yang dirujuknya) |
| `ya, tapi ubah ...` | Plan direvisi, lalu diminta persetujuan lagi |
| `tunda` | CR masuk backlog, plan dibatalkan |
| `tolak` | CR ditolak, plan dibatalkan (sebutkan alasannya bila ada) |
| `..., langsung kerjakan` | Tanpa plan — **hanya** untuk perubahan tanpa perubahan perilaku (typo, teks, refactor murni). Selalu dicatat di `docs/changes/tanpa-plan.md` |
| `hotfix: ..., langsung kerjakan` | Perbaikan darurat; CR wajib ditulis sesudahnya (`/erp-change hotfix`) |
| `baca ulang` | Mengizinkan agent membaca ulang file yang sudah dibaca |

## Arti pesan "[erp-agent-kit] Diblokir"
Pesan ini tanda pengaman bekerja, bukan error. Claude akan menyesuaikan sendiri.
| Pesan menyebut | Sebab | Yang terjadi selanjutnya |
|---|---|---|
| "sebelum pengguna menyetujui plan" | Belum ada plan yang Anda setujui | Claude menulis plan dan meminta "setuju" |
| "dokumen dulu, kode kemudian" | Plan merujuk CR yang belum dicatat di PRD | Claude memperbarui PRD dulu |
| "tidak sesuai struktur repo" | File baru di folder yang salah | Claude memindahkan ke lokasi yang benar |
| "migrasi yang sudah ada" | Mencoba mengedit migrasi lama | Claude membuat migrasi baru |
| "berisi rahasia" / ".env" | File rahasia | Hanya `.env.example` yang diubah; isi nilai asli sendiri |
| "Baca ulang diblokir" | Agent membaca file yang sama dua kali | Agent memakai isi yang sudah dibaca (hemat token) |
| "perintah ini melakukan ..." | Perintah yang bisa menghapus data | Jalankan sendiri bila memang perlu |
| "Mode tim" | Teammate menulis file milik teammate lain | Teammate mengirim pesan ke pemilik file |

## Menjalankan aplikasi (frontend + backend)
Gunakan perintah di bagian **Perintah** pada `CLAUDE.md` workspace — misalnya `make setup` (sekali) lalu `make dev`, `docker compose up`, atau VS Code **Terminal → Run Task → Dev: semua**. Jika belum ada, minta: `/erp-feature siapkan dev environment workspace: compose gabungan, Makefile setup/dev/test, tasks VS Code, proxy API` (klasifikasi non-fungsional).

## Di mana menemukan sesuatu
| Isi | Lokasi |
|---|---|
| Kebutuhan (PRD, ID mis. PUR-001) | `docs/prd/` (dokumen asli di `docs/prd/source/`) |
| Plan setiap perubahan | `docs/plans/` |
| Change Request & log tanpa plan | `docs/changes/` |
| Peta kode | `docs/CODEMAP.md` |
| Struktur folder | `docs/STRUCTURE.md` di setiap repo |
| Pelajaran agent | `.claude/agent-memory/<agent>/MEMORY.md` |

## Jangan
- Membuka Claude di subfolder repo, atau memakai mode plugin dan mode project bersamaan.
- Mengedit `.claude/erp-kit.json`, `.claude/hooks/`, atau file agent/skill kit secara manual — ubah lewat repo kit lalu `update`.
- Menulis status "disetujui" di plan/CR sendiri — status itu dicatat otomatis dari balasan Anda.
- Menyimpan password, token, atau data pribadi di memori agent, PRD, plan, atau CR (semuanya ikut ter-commit).
- Menjalankan `update` dengan versi kit berbeda oleh dua orang sekaligus — tetapkan satu pengelola kit.

## Jika ada yang tidak jalan
Jalankan `npx github:Ghifarial20/erp-agent-kit doctor .` (atau `/erp-start`). Penyebab paling umum: Claude dibuka dari folder yang salah, sesi lama belum ditutup, Node tidak terbaca, atau Git Bash belum ada di Windows.
