# Plan: {{judul singkat}}

- **Tanggal**: {{YYYY-MM-DD}}
- **Status**: menunggu persetujuan <!-- menunggu persetujuan | disetujui | selesai | dibatalkan -->
- **Jenis**: {{fitur baru | perubahan | perbaikan bug | refactor | infrastruktur}}
- **Klasifikasi**: {{tercakup | klarifikasi | bug | di luar dokumen | non-fungsional}}
- **Ukuran**: {{S | M | L}} — {{alasan 1 kalimat}}
- **Modul**: {{nama modul di CODEMAP}}
- **Repo terdampak**: {{repo tunggal | erp-backend, erp-frontend — workspace multi-repo, path file diawali nama repo}}
- **Mode eksekusi**: {{subagent (default) | tim — hanya untuk ukuran L, lihat skill erp-team}}

## Permintaan pengguna
> {{kutip prompt pengguna apa adanya}}

## Pemahaman
{{2–3 kalimat: apa yang akan dicapai dan untuk siapa}}

## Referensi PRD
<!-- Wajib: minimal satu ID kebutuhan PRD atau satu CR (kecuali Klasifikasi non-fungsional). -->
- Kebutuhan yang dikerjakan: {{ID kebutuhan PRD}}
- Change Request: {{CR-NNNN atau "tidak ada"}}
- Perubahan PRD setelah selesai: {{kebutuhan baru/berubah, dengan ID baru — atau "Tidak ada"}}

## Keputusan
| # | Keputusan | Sumber |
|---|---|---|
| 1 | {{...}} | pengguna |
| 2 | {{...}} | repo: `{{path}}` |

## Asumsi
Tidak ada. <!-- Wajib kosong. Asumsi yang tersisa harus diubah menjadi pertanyaan ke pengguna. -->

## Di luar cakupan
- {{...}}

## Rencana perubahan file
| File | Aksi | Agent | Alasan |
|---|---|---|---|
| `{{path}}` | buat / ubah / hapus | {{agent}} | {{...}} |

## Perubahan database
{{tabel/kolom/index baru, nama migrasi, dampak ke data lama — atau "Tidak ada"}}

## Perubahan API / kontrak
{{endpoint baru/berubah, perubahan kontrak — atau "Tidak ada"}}

## Acceptance criteria & test
- Given {{...}} When {{...}} Then {{...}}
- Test yang ditambahkan: {{unit/integrasi/E2E}}

## Dampak & risiko
- {{modul lain, data, performa, keamanan}}

## Rollback
{{cara membatalkan bila bermasalah: revert commit, migrasi pembalik, feature flag}}

## Langkah eksekusi
- [ ] 1. {{...}}
- [ ] 2. {{...}}
- [ ] Review & verifikasi sesuai ukuran (lihat tabel di skill erp-feature)
- [ ] Perbarui docs/CODEMAP.md dan gabungkan ke PRD (erp-prd update)

## Riwayat revisi
- {{YYYY-MM-DD}}: dibuat
