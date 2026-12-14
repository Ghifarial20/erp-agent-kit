# ERP Agent Kit

Plugin Claude Code berisi **tim AI untuk development, security, testing, dan deployment** aplikasi ERP: 7 subagent dengan memori per agent, 17 skill, change control, mode workspace multi-repo, hook pengaman (termasuk penegak struktur file), dan 2 server MCP.

**Stack-agnostic:** agent membaca stack dari bagian `## Stack` di `CLAUDE.md` repo (atau mendeteksinya dari file seperti `package.json`, `composer.json`, `pyproject.toml`, `go.mod`, `pom.xml`, `*.csproj`), lalu memakai profil stack yang sesuai. Profil tersedia untuk Node/TypeScript, PHP/Laravel, Python (Django/FastAPI), Go, Java/Kotlin (Spring Boot), C#/.NET, dan frontend React/Next, Vue/Nuxt, Angular, Svelte, serta server-rendered (Inertia/Livewire, HTMX, Razor). Stack lain didukung lewat template profil.

Cakupan: kit ini mulai bekerja dari spesifikasi/acceptance criteria dan (opsional) mockup yang Anda berikan. Analisis bisnis, desain UI/UX, dan keputusan akuntansi/pajak berada di luar kit.

## Mulai cepat

Panduan pemasangan satu halaman: **[MULAI.md](MULAI.md)** · pegangan pemakaian sehari-hari: **[CATATAN.md](CATATAN.md)** (ikut disalin ke setiap project di `docs/erp-agent-kit/`). Ringkasnya (ganti `Ghifarial20` dengan akun GitHub tempat repo ini disimpan):

| Situasi | Perintah |
|---|---|
| Bergabung ke project yang sudah memakai kit | `git clone` repo project → `claude` → `/erp-start` (tidak ada yang perlu dipasang) |
| Project ERP baru | `npx github:Ghifarial20/erp-agent-kit template erp` (atau **Use this template** jika repo `erp-workspace-template` sudah Anda buat) |
| Pasang ke project yang sudah berjalan | `npx github:Ghifarial20/erp-agent-kit install .` lalu commit `.claude/`, `.mcp.json`, `.gitignore` |
| Periksa setup | `npx github:Ghifarial20/erp-agent-kit doctor .` |
| Perbarui kit | `npx github:Ghifarial20/erp-agent-kit update .` (satu orang, lalu commit; yang lain `git pull`) |
| Pasang versi tertentu | `npx github:Ghifarial20/erp-agent-kit#v0.13.1 install .` |

Tanpa npx: clone repo ini lalu `node erp-agent-kit/cli/erp-kit.mjs <perintah>`. Sebagai plugin Claude Code (opsional): `/plugin marketplace add Ghifarial20/erp-agent-kit` lalu `/plugin install erp-agent-kit@erp-agent-kit` — jangan memakai mode plugin dan mode project bersamaan (doctor memperingatkannya).

### CLI `erp-kit`
| Perintah | Fungsi |
|---|---|
| `install <folder>` / `install --user` | Salin kit ke `<folder>/.claude` (commit untuk tim) atau `~/.claude`. Pengaturan lain, memori agent, PRD, plan, dan CR tidak disentuh; aman dijalankan ulang |
| `update <folder>` | Seperti install, lalu menampilkan isi CHANGELOG sejak versi yang terpasang dan menghapus file kit yang sudah tidak dipakai |
| `doctor <folder>` | Memeriksa Node, Git, Claude Code, GitHub CLI, Git Bash (Windows), pemasangan kit, memori, gerbang plan (diuji langsung), CLAUDE.md, workspace, PRD — tiap masalah dengan cara memperbaikinya |
| `uninstall <folder>` | Melepas kit; memori, `CLAUDE.md`, dan `docs/` tetap |
| `template <folder> [--single]` | Membuat workspace ERP siap pakai (atau satu repo) berisi kit, kerangka `docs/`, `CLAUDE.md`, dan `MULAI.md` — bisa dijadikan GitHub template repository |

File kit yang terpasang dicatat di `.claude/erp-kit.json`, sehingga update/uninstall hanya menyentuh file kit.

### Menjalankan agent
| Mau apa | Ketik |
|---|---|
| Mulai / orientasi | `/erp-start` |
| Simpan PRD/BRD | `/erp-prd import ~/Downloads/prd.pdf` lalu `erp-prd baseline 1.0` |
| Buat peta kode (repo sudah ada) | `/erp-codemap init` |
| Fitur dari PRD | `/erp-feature <fitur>` → jawab pertanyaan → balas **setuju** pada plan |
| Permintaan di luar dokumen | otomatis menjadi Change Request → balas **setuju / tunda / tolak** |
| Perubahan tanpa perubahan perilaku | `<perubahan>, langsung kerjakan` |
| Lanjut di sesi baru | `/clear` lalu `/erp-resume docs/plans/<file>.md` |
| Memori agent | `/erp-memory` |
| Pemakaian token | `/erp-token-report` |

## Isi kit

### Subagent (`agents/`)
| Area | Agent | Peran |
|---|---|---|
| Development | `database-architect` | ERD, skema, migrasi, index, tuning query |
| Development | `backend-engineer` | API & aturan bisnis di stack apa pun, transaksi DB, audit log, jurnal otomatis |
| Development | `frontend-engineer` | Layar SPA atau server-rendered, form transaksi, tabel data, pola UI ERP |
| Development | `code-reviewer` | Review kebenaran, arsitektur modul, over-engineering (read-only) |
| Security | `security-auditor` | Audit RBAC, IDOR/isolasi tenant, data pribadi, dependency (read-only) |
| Testing | `qa-engineer` | Test unit/integrasi/E2E dari acceptance criteria, edge case ERP |
| Deployment | `devops-engineer` | Docker, CI/CD, staging/produksi, backup & restore, kesiapan rilis |

### Skill (`skills/`)
| Skill | Fungsi |
|---|---|
| `/grill-me [topik]` | Mewawancarai Anda satu pertanyaan demi satu (tujuan, cakupan, aturan bisnis, data, izin, dampak modul, edge case, acceptance criteria) sampai maksud prompt benar-benar dipahami. Hal yang bisa ditemukan di repo tidak ditanyakan |
| `/erp-plan [perubahan]` | Menulis plan perubahan di `docs/plans/` (keputusan + sumbernya, file yang diubah, perubahan DB/API, test, risiko, rollback; **asumsi wajib kosong**) dan meminta persetujuan Anda |
| `/erp-feature <fitur>` | Workflow orkestrasi: database → kontrak API → backend → frontend → security + QA → review → kesiapan deploy → PR |
| `/erp-scaffold-repo [nama] [stack]` | Membuat repo ERP untuk stack pilihan, lengkap dengan CLAUDE.md (bagian Stack terisi), docker-compose, CI |
| `/erp-file-structure [init\|audit]` | Aturan struktur file per stack (modul, lapisan, test, migrasi). `init` membuat `docs/STRUCTURE.md` + `.claude/erp-structure.json`; `audit` memeriksa semua file di repo |
| `/erp-prd [import\|init\|update\|check]` | PRD sebagai sumber kebenaran lintas sesi di `docs/prd/` (indeks + satu file per modul, ID kebutuhan mis. `PUR-001`). `import` menyimpan PRD Anda (md/docx/pdf/teks) apa adanya di `docs/prd/source/` lalu menyusunnya; `init` menyusun PRD dari plan & spesifikasi yang ada; `update` menggabungkan setiap plan yang selesai; `check` mencari konflik prompt baru dengan PRD |
| `/erp-team <plan>` | **Mode tim opsional (eksperimental)**: menjalankan plan ukuran L dengan agent teams Claude Code — teammate paralel yang berbagi daftar tugas dan saling berkirim pesan, dengan kepemilikan file per teammate |
| `/erp-start` | Orientasi untuk orang baru: menjalankan doctor, menjelaskan alur kerja, dan menawarkan langkah berikutnya sesuai keadaan project |
| `/erp-change [<permintaan>\|backlog\|report\|hotfix]` | Change control untuk permintaan di luar BRD/PRD/desain: klasifikasi, Change Request + analisis dampak, keputusan setuju/tunda/tolak, backlog, laporan untuk pemilik dokumen |
| `/erp-memory [review\|show\|ingat\|lupakan]` | Melihat dan merawat memori per agent: ringkasan, pelajaran usang/duplikat/bertentangan dengan PRD, menambah atau menghapus pelajaran |
| `/erp-codemap [init\|update <modul>]` | Peta kode ringkas `docs/CODEMAP.md` per modul; dibaca agent sebelum membuka kode dan diperbarui otomatis di akhir setiap plan |
| `/erp-resume <plan>` | Melanjutkan pekerjaan dari file plan di sesi baru yang bersih (satu fitur, satu sesi) |
| `/erp-token-report` | Laporan ke mana token habis: per agent, per tool, file/perintah terbesar, file yang dibaca berulang, ukuran CLAUDE.md |
| `erp-stack-profiles` | Deteksi stack + profil per stack: perintah, ORM & migrasi, transaksi/lock, decimal, RBAC, test, audit dependency, Docker |
| `erp-domain` | Pengetahuan modul ERP, alur dokumen, tabel jurnal otomatis, glosarium |
| `erp-db-conventions` | Konvensi PostgreSQL: uang `numeric`, kolom audit, multi-tenant + RLS, migrasi |
| `erp-security-checklist` | Checklist keamanan ERP (RBAC, audit trail, UU PDP, OWASP) |

### Hook pengaman (`hooks/`) — butuh Node.js di PATH
- **Gerbang plan**: di proyek ERP, setiap prompt baru mengunci perubahan (Write/Edit dan perintah Bash yang mengubah repo, seperti install paket, migrasi, generator, `git commit`, `sed -i`, redirect ke file) sampai Anda menyetujui plan. Yang tetap boleh: membaca, mencari, menjalankan test, dan menulis file plan di `docs/plans/`. Balasan **"setuju"/"lanjut"/"oke"** menyetujui plan yang sedang menunggu. Balasan yang mengandung perubahan ("ya, tapi ubah ...") mengembalikan ke tahap perencanaan. **"tanpa plan"** atau **"langsung kerjakan"** melewati plan untuk satu prompt. Aktif hanya di repo yang punya `.claude/erp-structure.json` atau `CLAUDE.md` yang menyebut erp-agent-kit; matikan dengan env `ERP_PLAN_GATE=0`.
- Memblokir edit file `.env`, `*.pem`, `*.key` (kecuali `.env.example`).
- Memblokir edit **migrasi yang sudah ada** di semua stack (Prisma, Drizzle, Laravel, Django, Alembic, goose, Flyway, EF Core, Rails).
- Memblokir perintah berbahaya: `git push --force`, `git reset --hard`, `DROP/TRUNCATE`, hapus volume Docker, `rm -rf /`, dan perintah reset database tiap stack (`prisma migrate reset`, `artisan migrate:fresh`/`db:wipe`, `manage.py flush`, `alembic downgrade base`, `goose reset`, `flyway clean`, `dotnet ef database drop`, `rails db:reset`).

- **Penegak struktur file**: jika repo punya `.claude/erp-structure.json`, setiap **file baru** yang dibuat agent di luar struktur yang disepakati diblokir, dengan pesan yang menunjuk lokasi yang benar. File yang sudah ada tidak terpengaruh; repo tanpa file aturan tidak terpengaruh.

- **Anti baca ulang (hemat token)**: agent development (`database-architect`, `backend-engineer`, `frontend-engineer`, `code-reviewer`) tidak bisa membaca file yang sama dua kali dalam satu tugas, termasuk membaca balik file yang baru ditulisnya. Baca ulang tetap diizinkan jika file berubah di disk, bagian file yang diminta belum pernah dibaca, setelah percakapan dipadatkan (compaction), atau jika Anda menulis "baca ulang"/"re-read" di prompt. Agent lain dan sesi utama tidak dibatasi. Daftar agent bisa diubah lewat env `ERP_NO_REREAD_AGENTS` (dipisah koma).

### Change control (permintaan di luar dokumen)
Kit ini untuk development **setelah** BRD/PRD/desain ada. Prinsipnya: **dokumen dulu, kode kemudian**; penyetuju tunggal adalah Anda (pemilik produk).
1. **Klasifikasi** setiap permintaan perubahan: *tercakup* (plan biasa), *klarifikasi* (jawaban dicatat di PRD), *bug* (plan perbaikan), *di luar dokumen* (Change Request), *non-fungsional* (refactor/infra).
2. **Change Request** `docs/changes/CR-NNNN-*.md`: permintaan, alasan bisnis, dokumen terkait, dampak (modul, data, API, izin, akuntansi/stok, jadwal), opsi minimal vs lengkap, feature flag, usulan perubahan PRD.
3. **Satu balasan untuk CR + plan**: "setuju" menyetujui keduanya; "tunda" → CR ke backlog; "tolak" → CR ditolak. Keputusan dicatat hook di file CR beserta tanggalnya; status yang ditulis Claude sendiri dikembalikan ke "menunggu keputusan".
4. **PRD diperbarui sebelum kode**: `erp-prd update --cr CR-NNNN` menambah/mengubah kebutuhan (kolom Sumber berisi CR), menaikkan versi PRD, dan mencatat penyimpangan dari desain. Hook memblokir perubahan kode selama PRD belum mencatat CR yang dirujuk plan.
5. **Plan wajib punya rujukan**: ID PRD, CR, atau klasifikasi non-fungsional — tanpa itu, "setuju" tidak berlaku.
6. **"Langsung kerjakan" dipersempit** untuk perubahan tanpa perubahan perilaku dan selalu dicatat di `docs/changes/tanpa-plan.md`; hotfix ditandai "CR wajib menyusul".
7. **Baseline & laporan**: `erp-prd baseline 1.0` menandai versi yang disepakati per fase; `/erp-change backlog` untuk CR tertunda; `/erp-change report` untuk penulis BRD/PRD/desain.

### Memori per agent
Setiap agent memakai memori persisten Claude Code (`memory: project`) di `.claude/agent-memory/<agent>/MEMORY.md`, ikut ter-commit sehingga seluruh tim berbagi pelajaran yang sama.
- **Isinya pelajaran, bukan fakta**: jebakan teknis, keputusan tim beserta alasannya, preferensi review, risiko keamanan yang sudah diterima, test yang flaky. Fakta tetap di PRD, plan, CODEMAP, dan CLAUDE.md.
- **Siklus**: agent memeriksa memorinya di awal tugas dan menyimpan pelajaran baru di akhir (hanya jika ada).
- **Dijaga hook `memory-guard`**: agent hanya menulis di memorinya sendiri; `code-reviewer` dan `security-auditor` tetap hanya-baca di luar memorinya; `MEMORY.md` maks 50 baris (`ERP_MEMORY_MAX_LINES`); isi yang terlihat seperti rahasia ditolak.
- Memori boleh ditulis sebelum plan disetujui (seperti `docs/plans/`) dan tidak termasuk kepemilikan file di mode tim.
- **Syarat**: auto memory Claude Code aktif (default). Jika `autoMemoryEnabled` dimatikan, agent berjalan tanpa memori.
- Lihat/rapikan dengan `/erp-memory`; koreksi langsung dengan `/erp-memory lupakan <agent> <topik>`.

### Workspace multi-repo
- **Satu lead untuk dua repo**: Claude Code dibuka di folder workspace; `CLAUDE.md` tiap repo memberi stack dan perintahnya saat agent bekerja di repo itu.
- **Plan & PRD satu tempat**: di workspace; path file di plan diawali nama repo (`erp-backend/...`).
- **Git per repo**: branch bernama sama di setiap repo yang disentuh, commit & PR per repo yang saling menautkan, rilis mengikuti `releaseOrder` (backend dulu).
- **Kontrak API**: hook mengingatkan untuk menjalankan perintah generate klien frontend setiap kali kontrak backend berubah.
- **Peta kode**: per repo (`<repo>/docs/CODEMAP.md`) + indeks di workspace; `codemap-scan` memindai semua repo.
- **Mode tim**: `owns` memakai path berawalan repo; pengecekan tugas selesai membaca git di setiap repo.

### Mode tim (opsional, eksperimental)
Default kit adalah **subagent**: orkestrator memanggil agent satu per satu dan semua laporan kembali ke orkestrator. Mode tim memakai **agent teams** Claude Code: setiap teammate adalah sesi Claude terpisah yang bekerja paralel, mengambil tugas dari daftar bersama, dan bisa berkirim pesan langsung.

**Kapan dipakai**: hanya untuk plan ukuran **L** yang bisa dibagi ke set file yang tidak tumpang tindih (mis. backend, frontend, dan test dikerjakan bersamaan). Biaya token naik kira-kira sebanding jumlah teammate; untuk S/M tetap pakai subagent.

**Mengaktifkan** (di `.claude/settings.json` repo atau `~/.claude/settings.json`):
```json
{ "env": { "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1" } }
```
Efek samping: selama aktif, subagent yang diberi nama oleh Claude diluncurkan sebagai teammate. Kit sudah menginstruksikan orkestrator untuk tidak memberi nama subagent di mode subagent. Matikan dengan nilai `"0"` kapan saja; mode subagent tidak terpengaruh. Butuh sesi interaktif (tidak berjalan di `-p`/headless).

**Cara kerja**:
1. Plan ukuran L disetujui dengan **Mode eksekusi: tim** → `/erp-team <plan>`.
2. Lead menulis `.claude/erp-team.json`: teammate (nama + agent kit yang dipakai) dan file yang dimiliki masing-masing, diambil dari "Rencana perubahan file" di plan.
3. Lead menulis kontrak API dulu, membuat daftar tugas bersama dengan ketergantungan (db → backend & frontend paralel → security & QA → reviewer → devops), lalu men-spawn 3–5 teammate memakai definisi agent kit.
4. Pertanyaan teknis antar-teammate langsung; pertanyaan bisnis tetap ke Anda lewat lead (tanpa asumsi).

**Yang ditegakkan hook `team-guard`** (selama manifest `status: aktif`):
- Teammate yang dikenali hanya bisa menulis file miliknya; file milik teammate lain atau lead ditolak dengan petunjuk siapa pemiliknya. Jika identitas teammate tidak terbaca, penulisan dibatasi ke file yang tercantum di manifest.
- Subjek tugas wajib berawalan nama teammate (`[backend] PUR-004 ...`).
- Tugas implementasi tidak bisa ditandai selesai bila tidak ada perubahan pada file milik teammate itu.
- Teammate yang berjalan di sesi sendiri (split pane) tetap terkena gerbang plan: hanya bisa mengubah file bila plan tim sudah Anda setujui.

**Keterbatasan** (dari fitur agent teams): `/resume` dan `/rewind` tidak memulihkan teammate in-process (lanjutkan dengan `/erp-resume <plan>` di mode subagent atau spawn ulang dari manifest), status tugas kadang terlambat diperbarui, satu tim per sesi, teammate tidak bisa membuat tim sendiri.

### PRD lintas sesi
- **Memberikan PRD**: tempel teksnya atau sebut file-nya ("ini PRD saya: ~/Downloads/prd.pdf") → `erp-prd import` menyimpan dokumen asli, memecahnya per modul dengan ID kebutuhan, dan menanyakan bagian yang ambigu. PRD lama tidak ditimpa; perbedaannya ditanyakan per poin.
- **Tanpa PRD**: setiap fitur yang selesai digabungkan otomatis ke PRD (`erp-prd update` di akhir setiap plan), sehingga PRD tumbuh dari prompt-prompt Anda. Untuk proyek yang sudah berjalan, `erp-prd init` menyusunnya dari plan dan spesifikasi yang ada.
- **Sesi baru**: hook di awal sesi (termasuk setelah `/clear` dan compaction) menyuntikkan ringkasan PRD (visi, cakupan, daftar modul + status, aturan lintas modul; maks 40 baris). Agent lalu membaca hanya file modul PRD yang relevan.
- **Dipakai di mana**: `grill-me` tidak menanyakan hal yang sudah ada di PRD dan menanyakan konflik; plan mencantumkan ID kebutuhan yang dikerjakan; `qa-engineer` menamai test dengan ID kebutuhan; plan selesai → PRD diperbarui.
- `docs/prd/` boleh ditulis sebelum persetujuan plan (seperti `docs/plans/`), karena isinya berasal dari dokumen Anda atau dari plan yang sudah disetujui. `ERP_PRD_CONTEXT=0` mematikan ringkasan otomatis.

### Penghemat token
| Mekanisme | Cara kerja |
|---|---|
| Output test/lint/build diringkas | Hook mengganti output panjang (>60 baris untuk test/lint/build, >400 untuk perintah lain) dengan baris gagal/error + ringkasan + ekor; output lengkap disimpan ke file log untuk di-Grep. Exit code tidak berubah. `ERP_QUIET_OUTPUT=0` mematikan |
| Test terdampak & mode senyap | Setiap profil stack punya baris "Hemat output"; agent menjalankan test modul terdampak saja |
| Peta kode | Agent membaca `docs/CODEMAP.md` dulu, lalu hanya membuka file yang perlu |
| Ukuran plan S/M/L | `erp-feature` hanya menjalankan agent yang dibutuhkan ukuran perubahan |
| Model per agent | `frontend-engineer`, `qa-engineer`, `devops-engineer` memakai `sonnet`; lainnya mengikuti model sesi. Pencarian luas didelegasikan ke subagent bawaan Explore |
| Paket tugas & laporan serah-terima | Orkestrator mengirim paket tugas ringkas; agent membalas laporan maks 20 baris (reviewer/auditor maks 30) yang diteruskan apa adanya |
| Blokir bacaan mahal | Lockfile, `vendor/`, `node_modules/`, `dist/`, hasil generate, dan file >800 baris tanpa `offset`/`limit` diblokir di proyek ERP (`ERP_MAX_READ_LINES`, `ERP_BLOCK_NOISY_READS=0`) |
| Anti baca ulang | Agent development tidak membaca file yang sama dua kali |
| Satu fitur, satu sesi | `/clear` lalu `/erp-resume <plan>`; persetujuan plan dicatat hook di file plan sehingga sesi baru tidak perlu disetujui ulang |
| Diff terfilter | Reviewer & auditor mulai dari `git diff --stat` tanpa lockfile/hasil generate, lalu diff per file |
| Grill-me berkelompok | Pertanyaan yang tidak saling bergantung digabung dalam satu kartu (maks 4) |
| Tanpa tumpang tindih Superpowers | Di proyek ERP hanya `test-driven-development` dan `systematic-debugging` dari Superpowers yang dipakai |
| CLAUDE.md ringkas | Template 33 baris (target < 100), detail di `docs/` |
| Pengukuran | Hook mencatat ukuran setiap hasil tool ke `.claude/erp-usage.jsonl` (masukkan ke `.gitignore`); lihat dengan `/erp-token-report`. `ERP_USAGE_LOG=0` mematikan |

### Struktur file
Struktur repo dijaga di tiga lapis:
1. **Sebelum menulis** — setiap agent development membaca `docs/STRUCTURE.md`, dan `/erp-feature` menyusun rencana file (apa dibuat di mana) sebelum agent bekerja.
2. **Saat menulis** — hook memblokir file baru di lokasi yang salah.
3. **Setelah menulis** — `code-reviewer` dan CI menjalankan audit struktur, sehingga file yang dibuat manusia juga diperiksa.

Contoh aturan siap pakai tersedia untuk NestJS+Next monorepo, Laravel, Django, FastAPI, Go, Spring Boot, .NET, dan repo frontend terpisah (`skills/erp-file-structure/examples/`).

### MCP (`.mcp.json`)
- **context7** — dokumentasi library terbaru (Laravel, Django, Spring, .NET, Next.js, dll.) agar agent tidak memakai API usang.
- **playwright** — agent bisa membuka aplikasi di browser untuk E2E dan cek UI.

## Plugin pendamping (opsional)
| Plugin | Fungsi | Instalasi |
|---|---|---|
| **Superpowers** (obra) | Disiplin kerja: brainstorming, writing-plans, TDD, systematic debugging, code review | `/plugin install superpowers@claude-plugins-official` atau `/plugin marketplace add obra/superpowers-marketplace` lalu `/plugin install superpowers@superpowers-marketplace` |
| **Ponytail** (DietrichGebert) | Menahan agent dari over-engineering; `/ponytail-review`, `/ponytail-debt` untuk melacak shortcut | `/plugin marketplace add DietrichGebert/ponytail` lalu `/plugin install ponytail@ponytail` (butuh Node.js) |

Catatan kombinasi: Superpowers mendorong proses yang teliti (plan + TDD), Ponytail mendorong kode minimal. Keduanya saling melengkapi untuk ERP — teliti di aturan bisnis, minimal di abstraksi. Jika terasa saling tarik, gunakan Ponytail level `lite`.

MCP opsional yang berguna nanti: server MCP PostgreSQL (read-only ke DB development) untuk agent database, dan GitHub MCP untuk issue/PR.

## Cara pakai sehari-hari

### Alur setiap prompt
```
Prompt Anda ─┬─ pertanyaan informasi ──► dijawab langsung, tidak ada perubahan
             └─ permintaan perubahan ──► /grill-me (tanya jawab) ──► /erp-plan (docs/plans/...)
                                          ──► Anda balas "setuju" ──► agent mengerjakan persis sesuai plan
                                          ──► ada hal baru/penyimpangan? berhenti, revisi plan, setujui ulang
```
Agent tidak boleh berasumsi: jika ada yang kurang jelas di tengah pekerjaan, mereka berhenti dan mengembalikan **PERTANYAAN UNTUK PENGGUNA** lengkap dengan opsi dan rekomendasi.

```
/erp-scaffold-repo erp-platform laravel + vue   # sekali, di awal (atau tanpa stack → agent akan bertanya)
/erp-file-structure init                          # jika repo sudah ada tapi belum punya aturan struktur
/erp-file-structure audit                         # cek file yang sudah ada
/erp-feature docs/specs/inventory/master-produk.md
/erp-feature purchase order dengan approval 2 level (acceptance criteria: ...)
```
Atau panggil agent langsung: "pakai security-auditor untuk cek modul purchasing".

## Saran agent tambahan (tetap dalam cakupan dev/security/testing/deployment)
| Area | Agent | Kapan perlu |
|---|---|---|
| Development | `integration-engineer` | Integrasi e-Faktur/Coretax, bank (VA, mutasi), payment gateway, marketplace |
| Development | `data-migration-engineer` | Impor data dari sistem lama/Excel (saldo awal, master data) |
| Security | `pentest-agent` | Uji black-box terhadap staging (auth, IDOR, rate limit) sebelum go-live |
| Testing | `performance-tester` | Load test (k6) untuk posting massal, laporan, dan tutup bulan |
| Deployment | `sre-agent` | Setelah produksi jalan: monitoring, alert, analisis insiden, postmortem |

Untuk menambah agent: buat file `agents/<nama>.md` dengan format yang sama, naikkan `version` di `plugin.json`.

## Menambah stack baru
Salin `skills/erp-stack-profiles/references/_template.md`, isi untuk stack Anda (mis. `ruby-rails.md`), dan tambahkan baris deteksinya di tabel `skills/erp-stack-profiles/SKILL.md`. Atau cukup isi bagian `## Stack` dan `## Perintah` di `CLAUDE.md` repo — agent akan mengikutinya.

## Saran repository
Lihat `docs/REPOSITORY.md`.

## Untuk pengelola kit
1. Ubah kit, lalu samakan versi di `package.json` dan `.claude-plugin/plugin.json`, dan tambahkan bagian baru di atas `CHANGELOG.md`.
2. `npm test` (uji semua hook, CLI, dan struktur plugin; tanpa dependency).
3. Commit, buat tag `v<versi>`, push dengan `git push --follow-tags`. GitHub Actions menjalankan uji, memvalidasi plugin, mencoba template + doctor, lalu membuat GitHub Release dari CHANGELOG.
4. Perbarui template: `npx github:Ghifarial20/erp-agent-kit update <clone erp-workspace-template>` lalu commit di repo template.
5. Umumkan: anggota tim menjalankan `update` di project mereka (atau satu orang, lalu commit).

