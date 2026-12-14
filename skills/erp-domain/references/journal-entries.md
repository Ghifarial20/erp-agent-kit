# Jurnal Otomatis Umum (metode perpetual)

Nama akun adalah contoh; pemetaan sebenarnya dikonfigurasi per perusahaan (account mapping). Tarif pajak selalu dibaca dari konfigurasi — verifikasi tarif yang berlaku sebelum dipakai.

| Event | Debit | Kredit | Catatan |
|---|---|---|---|
| Goods Receipt (barang diterima, belum ada tagihan) | Persediaan | Hutang Belum Ditagih (GRNI) | Nilai = qty × harga PO |
| Vendor Bill atas GR | Hutang Belum Ditagih (GRNI); PPN Masukan | Hutang Usaha | Selisih harga → akun selisih harga/persediaan |
| Pembayaran ke supplier | Hutang Usaha | Kas/Bank | PPh dipotong (jika ada) → Hutang PPh |
| Delivery Order | HPP | Persediaan | Nilai = metode costing (rata-rata tertimbang/FIFO) |
| Customer Invoice | Piutang Usaha | Pendapatan Penjualan; PPN Keluaran | Diskon → akun potongan penjualan atau neto |
| Penerimaan dari customer | Kas/Bank | Piutang Usaha | Selisih kurs → laba/rugi selisih kurs |
| Retur penjualan | Retur Penjualan; PPN Keluaran | Piutang Usaha | Ditambah balik: Persediaan (D) / HPP (K) |
| Retur pembelian | Hutang Usaha | Persediaan; PPN Masukan | |
| Stock adjustment (kurang) | Beban Selisih Persediaan | Persediaan | Lebih → kebalikannya |
| Uang muka penjualan | Kas/Bank | Uang Muka Pelanggan | Dipakai saat invoice |
| Penyusutan aset tetap | Beban Penyusutan | Akumulasi Penyusutan | Bulanan |

Invarian: setiap jurnal Σ debit = Σ kredit, memiliki referensi ke dokumen sumber, tanggal dalam periode terbuka, dan tidak dapat diedit setelah posted.
