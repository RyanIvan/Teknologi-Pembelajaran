# VLAN BLOK

Media interaktif buat materi **Konfigurasi dan Pengujian VLAN pada MikroTik** (XI TKJ, Pertemuan 5).
Dibuat Ryan Ivan Pratama, 2026. Versi 1.0.

Isinya: materi interaktif, 6 level game, kuis akhir, sama sertifikat yang bisa dicetak.
Gaya tampilannya blok warna + papan sirkuit: garis hitam tebal, bayangan keras, tanpa sudut bulat.

## BUKA

1. Dobel-klik `media/index.html`. Paling enak di Chrome.
2. Gak butuh internet, server, atau install apa pun.
3. Progres disimpan di browser itu (localStorage, kunci `RYAN_VLAN_V1`). Ganti browser = mulai dari nol.

## BUAT SIAPA

Siswa XI TKJ SMK Negeri 1 Sawit (belajar mandiri, remedial, pengayaan). Guru juga bisa pakai buat demo di kelas.

Tujuan pembelajaran yang dilatih (dari modul ajar MIKRO-NET Pertemuan 5):

| Kode | Tujuan | Dilatih di |
|---|---|---|
| T-1 | Jelasin VLAN, broadcast domain, tag 802.1Q, access vs trunk | Materi, Level 1, 2 |
| T-2 | Rancang pembagian VLAN &amp; IP | Level 2, 4, 5 |
| T-3 | Atur bridge VLAN filtering (access &amp; trunk) | Level 3 |
| T-4 | Atur interface VLAN, gateway, DHCP (inter-VLAN routing) | Level 5 |
| T-5 | Uji pemisahan &amp; konektivitas antar-VLAN | Level 4, 5 |
| T-6 | Analisis &amp; perbaiki gangguan VLAN sesuai SOP | Level 6 |

## ISI FOLDER

```
media/
  index.html            beranda: papan animasi + menu ubin per VLAN
  page/guide.html       petunjuk
  page/learn.html       materi (5 tab)
  page/map.html         peta level, bintang, total skor
  page/quiz.html        kuis akhir
  page/score.html       hasil + sertifikat
  page/credit.html      tentang
  page/config.html      pengaturan
  lvl/lvl-1.html ... lvl-6.html
  static/main.css       semua gaya
  static/app.js         simpan, suara, modal, PG, isian, seret-taruh, SVG, kerangka level
  static/lvl-1.js ... lvl-6.js   satu file per level
  static/home.js, learn.js, map.js, quiz.js, score.js, config.js
```

Total sekitar 270 KB, tanpa gambar luar, tanpa font online (pakai font bawaan Windows: Franklin Gothic, Segoe UI, Consolas).

## LEVEL

| No | Nama | Jenis | Isi |
|---|---|---|---|
| 1 | Pecah Broadcast | adaptasi Misi 1 web | klik PC buat kirim broadcast (tanpa/pakai VLAN), 4 ronde tebak penerima, animasi frame bertag lewat trunk + 6 PG, 3 PG konsep |
| 2 | Sortir Port &amp; IP | adaptasi Misi 1 &amp; 2 web | seret 8 port ke access 10/20/30/trunk, seret 10 IP ke VLAN-nya (ada jebakan 192.168.21.x, 169.254.x.x) |
| 3 | Winbox Bridge VLAN | adaptasi Misi 3 web | PVID + frame types, tabel tagged/untagged 3 VLAN, Safe Mode lalu VLAN filtering, 2 isian perintah terminal |
| 4 | Cat Port Switch | baru | cat 8 port RJ45 sesuai VLAN perangkat, 5 tebakan ping + animasinya |
| 5 | Kurir Inter-VLAN | baru | antar paket hop demi hop (satu VLAN, antar-VLAN, internet, drop firewall), soal tiap ronde, 3 isian gateway |
| 6 | Dokter VLAN | baru | urutkan 7 langkah SOP (seret ke slot), 5 router "sakit": diagnosis PG + perbaikan isian |

Aturan tiap level:
- Ada layar target di awal, langkah A/B/C kebuka berurutan.
- Salah langsung dikasih alasan, boleh coba lagi.
- **Bantuan** di bar atas: bintang -1 dan skor -10.
- Bintang mulai 3: -1 kalau salah >= 3, -1 lagi kalau salah >= 6, -1 kalau pakai bantuan (min 1).
- Skor = 100 - 5 x salah - 10 x bantuan - telat (maks -10), paling kecil 40. Yang disimpan rekor terbaik.
- Level berikutnya kebuka kalau level sebelumnya beres. Kuis kebuka kalau 6 level beres.

Kuis: 10 PG + 5 isian, diambil acak dari bank 14 PG dan 7 isian. Soal &amp; opsi diacak, pembahasan muncul setelah dikumpulin. Nilai akhir = (rata skor level + nilai kuis) / 2 &rarr; Sangat Baik / Baik / Cukup / Perlu Bimbingan.

## TEKNIK DMI

| Teknik | Dipakai di | Kode kunci |
|---|---|---|
| Drag &amp; drop | Level 2 (port, IP), Level 6 (urutan SOP) | `static/app.js` baris 327 `dragDrop()`; pointer di baris 385, ketuk/klik di 426, Esc di 435; dipanggil di `lvl-2.js` 55 &amp; 77, `lvl-6.js` 86 |
| Isian singkat | Level 3, 5, 6, kuis bagian B | `app.js` 287 `shortAns()`, pencocokan longgar di 81 `accept()`; kuis `quiz.js` 92 |
| Pilihan ganda | Level 1, 4, 5, 6, kuis bagian A | `app.js` 243 `mcq()` + 276 `mcqList()`; kuis `quiz.js` 49 &amp; 74 |
| Objek interaktif animasi | papan beranda, diagram materi, semua panggung SVG level | `app.js` 465 `devSvg()`, 477 `packet()` (paket kotak meluncur); `lvl-4.js` port RJ45 `l4Rj()`; `lvl-5.js` `hop()` |
| Tombol navigasi | semua halaman: tombol kembali besar kiri atas + Beranda + Suara; menu ubin di beranda | `app.js` 179 `wireTopbar()`, 202 `modal()`; `index.html` blok `.tiles` |

Pendukung lain: suara Web Audio (klik kayu dari noise + nada triangle) di `app.js` 120-152, kerangka level (target, bantuan, bintang, skor) di `app.js` 521 `startLevel()`, sertifikat `score.js` + `@media print` di akhir `main.css`.

## KONTROL

- Mouse: klik, seret kartu ke kotak.
- HP: ketuk kartu (jadi kuning), terus ketuk kotaknya.
- Keyboard: `Tab` ke kartu, `Enter`, `Tab` ke judul kotak, `Enter`. `Esc` batal. Perangkat di gambar juga bisa `Enter`/`Spasi`. Tab materi bisa panah kiri/kanan.
- Pengaturan: suara nyala/mati, kurangi animasi (ikut juga setelan sistem `prefers-reduced-motion`), ganti nama, reset progres (pakai konfirmasi).

## CATATAN DEV

- HTML/CSS/JS polos, tanpa library. Gak ada `fetch`, semua data soal ada di file JS-nya.
- Helper `$` dan `$$` di `app.js`, kutip dua, indent 4 spasi, atribut data pakai kebab-case (`data-vlan-id`, `data-piece-id`, `data-zone-id`).
- localStorage dibungkus try/catch; kalau diblok, progres disimpan di memori sampai halaman ditutup.
- Diagram SVG ganti tata letak di layar sempit (&lt; 560 px) dan digambar ulang kalau lebar layar berubah.
- Diuji otomatis pakai Playwright + Chrome (`_alat/uji-06.py`): semua level dimainkan dengan salah dulu, pakai bantuan sekali, seret mouse + ketuk + keyboard, kuis, sertifikat, cetak, reset, cek overflow di 1366, 375, dan 360 px.

## BUG YANG DIKETAHUI

- Kalau ukuran jendela diubah pas animasi paket lagi jalan, diagram baru digambar ulang setelah ukuran diubah lagi (gambar lama tetap kepakai, gak rusak, cuma belum pindah tata letak).
- Font Franklin Gothic cuma ada di Windows. Di HP Android/iPhone judul jatuh ke Impact/sans-serif bawaan, jadi tampilannya agak beda.
- Waktu target cuma dihitung dari jam perangkat; kalau tab ditinggal lama, waktu tetap jalan dan skor bisa turun sampai -10.

## SUMBER

Modul ajar MIKRO-NET Pertemuan 5 (Konfigurasi dan Pengujian VLAN pada MikroTik), dokumentasi RouterOS v7 (Bridge VLAN Filtering, VLAN, DHCP), IEEE 802.1Q.
