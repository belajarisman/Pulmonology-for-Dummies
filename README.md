# Pulmonology for Dummies

Kalkulator, staging, dan algoritma klinis paru berbasis web (HTML, CSS, JavaScript murni, tanpa framework).

## Struktur folder

```
index.html            Kerangka halaman (markup)
css/app.css           Seluruh tampilan (tema terang default, tema gelap opsional)
js/boot.js            Memuat data JSON lalu menjalankan app.js
js/app.js             Logika kalkulator, staging, algoritma, foto toraks
data/manifest.json    Daftar file data dan tanggal versi
data/onkologi.json    TNM, regimen, radioterapi, kegawatan onkologi, EGFR, histopatologi, KPKSK
data/algoritma.json   Isi tata laksana yang ditampilkan di dalam kalkulator terintegrasi
data/panduan.json     Panduan (WHO analgesic ladder, HAP, TB-HIV, dll.)
data/referensi.json   Kartu referensi (SBRT, indeks kemoterapi, dll.)
data/alat.json        Daftar alat di beranda, kategori, ikon, judul, kata kunci pencarian
data/foto-toraks.json Skema ceklis dan kalimat normal foto toraks (dipakai juga oleh modul AI)
data/kasus.json       Kasus latihan: langkah, pilihan, skor, umpan balik; ex = suara napas, pk = perkusi, us = USG di empat titik
data/dosis.json       Dosis antimikroba menurut fungsi ginjal (57 obat, panduan Stanford 2026)
data/singkatan.json   Daftar singkatan: [padanan Indonesia, istilah Inggris]
sw.js                 Pemakaian luring dan pembaruan versi (paket berkas utuh)
manifest.webmanifest  Nama dan ikon saat dipasang di ponsel (icons/)
tools/build-single.js Membuat versi satu file (dist/pulmonology-single.html)
worker/index.js       Menerima formulir masukan, meneruskannya ke GitHub Issues
wrangler.jsonc        Pengaturan deploy Cloudflare Workers
tests/                Uji otomatis (regresi, fitur baru, smoke test)
_headers              Aturan cache untuk Cloudflare
```

## Perintah

```
npm start              jalankan server lokal (buka http://localhost:3000)
npm test               jalankan semua uji (perlu Playwright, lihat PANDUAN-DEPLOY.md)
npm run build:single   buat versi satu file di folder dist/
```

Panduan lengkap edit data, uji, dan deploy ke GitHub + Cloudflare Workers: lihat **PANDUAN-DEPLOY.md**.

Catatan klinis: alat ini adalah alat bantu edukasi dan keputusan klinis, bukan pengganti penilaian dokter. Persamaan prediksi Pneumobile belum memiliki publikasi atau validasi eksternal.
