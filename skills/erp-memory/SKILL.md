---
name: erp-memory
description: Melihat, merawat, dan mengoreksi memori per agent ERP (.claude/agent-memory/<agent>/MEMORY.md) - ringkasan isi semua memori, pemeriksaan pelajaran usang/duplikat/bertentangan dengan PRD, serta menambah atau menghapus pelajaran atas permintaan pengguna. Gunakan saat pengguna berkata "/erp-memory", "apa yang diingat agent", "lupakan ...", "ingatkan backend-engineer bahwa ...", atau "rapikan memori agent".
argument-hint: "[review | show <agent> | ingat <agent> <pelajaran> | lupakan <agent> <topik>]"
---

# Memori Agent ERP

Argumen: $ARGUMENTS

Setiap agent kit punya memori proyek di `.claude/agent-memory/<agent>/MEMORY.md` (di workspace multi-repo: di folder workspace). Memori berisi **pelajaran**, bukan fakta: fakta ada di PRD, plan, CODEMAP, dan CLAUDE.md. Memori ikut ter-commit, jadi seluruh tim berbagi pelajaran yang sama.

## Tanpa argumen atau `review`
1. Untuk setiap folder di `.claude/agent-memory/`: jumlah baris `MEMORY.md` dan tanggal pelajaran terbaru/terlama. Baca isinya sekali per agent.
2. Tandai, per agent:
   - **Usang**: merujuk file/ID PRD/plan yang sudah tidak ada atau dibatalkan (cek cepat dengan Glob/Grep).
   - **Duplikat**: pelajaran yang sama di satu agent, atau di beberapa agent (cukup di agent yang paling relevan).
   - **Bertentangan dengan PRD/plan**: sebutkan ID-nya. PRD/plan yang berlaku.
   - **Seharusnya bukan memori**: fakta yang mestinya ada di PRD/CODEMAP/CLAUDE.md, potongan kode, data pribadi.
   - **Mendekati batas** (> 40 dari 50 baris).
3. Tampilkan ringkasan per agent (≤ 5 baris per agent) dan daftar usulan perubahan. **Jangan mengubah apa pun** sebelum pengguna menyetujui usulan tersebut.

## `show <agent>`
Tampilkan isi `MEMORY.md` agent itu apa adanya.

## `ingat <agent> <pelajaran>`
Tambahkan satu baris berformat `- [YYYY-MM-DD] <pelajaran> (sumber: pengguna)` ke memori agent tersebut. Jika pelajaran itu sebenarnya aturan proyek yang berlaku untuk semua agent, sarankan menaruhnya di `CLAUDE.md` atau PRD dan tanyakan pilihan pengguna. Jika bertentangan dengan PRD, tanyakan dulu.

## `lupakan <agent> <topik>`
Tampilkan baris yang cocok, minta konfirmasi, lalu hapus. Jangan menyisakan versi "sudah tidak berlaku"; hapus sepenuhnya.

## Aturan
- Batas 50 baris per `MEMORY.md` dan larangan rahasia ditegakkan hook; ringkas sebelum menambah bila mendekati batas.
- Perubahan memori adalah perubahan file biasa: sertakan dalam commit berikutnya dengan pesan `chore(memory): ...`.
