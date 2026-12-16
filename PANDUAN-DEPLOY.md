# Panduan: edit data, uji, dan deploy ke GitHub + Cloudflare Pages

Panduan ini ditulis untuk pemula. Tidak perlu memahami pemrograman untuk memperbarui isi klinis; cukup mengedit file JSON di folder `data/`.

## 1. Kenapa file dipisah?

Sebelumnya semua isi ada dalam satu file `index.html` (sekitar 630 KB). Sekarang dipisah:

- **Isi klinis** (teks algoritma, panduan, regimen, kegawatan onkologi, skema foto toraks) ada di `data/*.json`. Ini yang paling sering diperbarui.
- **Tampilan** ada di `css/app.css`.
- **Logika perhitungan** ada di `js/app.js`.

Keuntungannya: perubahan kecil (misalnya dosis atau teks rekomendasi) cukup di satu file JSON, riwayat perubahan terlihat jelas di GitHub, dan setiap perubahan otomatis tayang lewat Cloudflare Pages.

## 2. Alat yang perlu dipasang (sekali saja)

1. **Akun GitHub**: daftar di https://github.com (gratis).
2. **Akun Cloudflare**: daftar di https://dash.cloudflare.com (gratis).
3. **Visual Studio Code** (editor teks): https://code.visualstudio.com
4. **Node.js versi LTS** (untuk server lokal dan uji): https://nodejs.org
5. **GitHub Desktop** (agar tidak perlu perintah git): https://desktop.github.com

Opsional, untuk menjalankan uji otomatis: buka terminal di folder proyek lalu jalankan

```
npm install
npx playwright install chromium
```

## 3. Menjalankan di komputer sendiri

File ini memuat data dengan `fetch`, jadi **tidak bisa dibuka dengan klik dua kali** `index.html` (browser memblokir pemuatan file lokal). Jalankan server lokal:

```
npm start
```

Lalu buka alamat yang muncul (biasanya http://localhost:3000). Bila muncul kotak merah "Data gagal dimuat", berarti halaman dibuka tanpa server atau ada file JSON yang rusak.

## 4. Cara mengedit isi klinis (JSON)

Contoh: mengubah teks kegawatan onkologi sindrom vena kava superior.

1. Buka `data/onkologi.json` di VS Code.
2. Tekan Ctrl+F, cari `"svc"`.
3. Ubah teks di dalam tanda kutip. Simpan.

Aturan penting JSON:

- Teks selalu di dalam tanda kutip ganda `"..."`.
- Antar-item dipisah koma, tetapi **tidak ada koma setelah item terakhir** dalam `{ }` atau `[ ]`.
- Tanda kutip ganda di dalam teks ditulis `\"`.
- HTML sederhana boleh dipakai di dalam teks, misalnya `<b>tebal</b>`.
- VS Code akan memberi garis merah bila format JSON salah. Perbaiki sebelum menyimpan.

Peta isi file data:

| Yang ingin diubah | File | Kunci |
|---|---|---|
| Definisi T, N, M dan teks tatalaksana | onkologi.json | `TNM_INFO`, `TX_TEXT` |
| Regimen dan dosis kemoterapi | onkologi.json | `LUNG_REGIMENS` |
| Teks radioterapi | onkologi.json | `RT_TEXT` |
| Kegawatan onkologi (11 kondisi) | onkologi.json | `ONC_EM` |
| Histopatologi/IHK dan ringkasan KPKSK | onkologi.json | `HISTO_REF`, `SCLC_REF` |
| Klasifikasi EGFR | onkologi.json | `EGFR_CLASS`, `EGFR_SUB_TX` |
| Algoritma langkah demi langkah | algoritma.json | `ALGORITHMS.<nama>.steps` |
| Panduan (WHO ladder, HAP, TB-HIV, dll.) | panduan.json | `GUIDES.<nama>` |
| Kartu referensi | referensi.json | `REFCARDS.<nama>` |
| Nama alat di beranda, kategori, pencarian | alat.json | `TOOLS`, `CATEGORIES`, `KW` |
| Ceklis dan kalimat normal foto toraks | foto-toraks.json | `CXR_SCHEMA` |

Struktur langkah algoritma (di `algoritma.json`):

```json
"5": {
  "type": "decision",
  "title": "Judul langkah",
  "body": "Teks penjelasan",
  "options": [
    { "label": "Ya", "next": 6 },
    { "label": "Tidak", "next": 7 }
  ]
}
```

`type` dapat berisi `start`, `decision`, `action`, `outcome`, atau `warning`. Setiap `next` harus menunjuk nomor langkah yang ada; uji otomatis akan memeriksa ini.

Rumus perhitungan (misalnya Pneumobile, SOFA-2, CTR) ada di `js/app.js` karena berupa kode. Ubah hanya bila paham JavaScript, lalu jalankan uji.

Setelah mengubah data, naikkan tanggal `version` di `data/manifest.json` agar mudah dilacak.

## 5. Menguji sebelum dipublikasikan

```
npm test
```

Hasil yang diharapkan:

```
regresi.js: 115 lulus, 0 gagal
fitur-baru.js: 57 lulus, 0 gagal
smoke.js: ... SMOKE checked 309 fail 0
```

Bila ada yang gagal, baris FAIL menunjukkan alat atau langkah yang bermasalah. Bila Playwright tidak terpasang, minimal buka `npm start` dan cek halaman yang diubah secara manual.

## 6. Mengunggah ke GitHub (pertama kali)

Cara termudah dengan GitHub Desktop:

1. Buka GitHub Desktop, masuk dengan akun GitHub.
2. Menu **File > Add local repository**, pilih folder proyek ini. Bila diminta, klik **create a repository**.
3. Isi nama, misalnya `pulmonology-for-dummies`. Klik **Create repository**.
4. Klik **Publish repository**. Centang **Keep this code private** bila belum ingin publik (Cloudflare tetap bisa membaca repo privat).

Alternatif lewat terminal:

```
git init
git add .
git commit -m "Versi awal"
git branch -M main
git remote add origin https://github.com/NAMA-AKUN/pulmonology-for-dummies.git
git push -u origin main
```

File `.gitignore` sudah mengecualikan `node_modules/` dan `dist/`.

## 7. Menghubungkan ke Cloudflare Pages (pertama kali)

1. Masuk ke https://dash.cloudflare.com.
2. Buka **Workers & Pages**, klik **Create application**.
3. Pilih tab atau tautan **Pages**, lalu **Import an existing Git repository**.
4. Hubungkan akun GitHub (**+ Add account**, lalu **Install & Authorize**). Pilih repo `pulmonology-for-dummies`.
5. Pengaturan build:
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: **kosongkan**
   - Build output directory: `/` (atau kosongkan; isinya sudah siap tayang)
6. Klik **Save and Deploy**. Dalam 1 sampai 2 menit situs tayang di alamat `https://<nama-proyek>.pages.dev`.

File `_headers` mengatur agar data JSON tidak di-cache lama, sehingga pembaruan langsung terlihat.

Tampilan menu Cloudflare kadang berubah nama. Bila tombol berbeda, cari opsi "Pages" dan "Connect to Git".

## 8. Alur memperbarui isi setelahnya

1. Edit file di VS Code (misalnya `data/onkologi.json`).
2. `npm test` (atau cek manual dengan `npm start`).
3. Di GitHub Desktop: tulis ringkasan perubahan (misalnya "Update dosis durvalumab"), klik **Commit to main**, lalu **Push origin**.
4. Cloudflare otomatis membangun ulang. Cek status di **Workers & Pages > proyek > Deployments**.

Tips aman: buat branch baru (GitHub Desktop: **Branch > New branch**) untuk perubahan besar. Cloudflare membuat **preview** dengan alamat tersendiri untuk setiap branch, sehingga bisa dicek dulu sebelum digabung ke `main`.

## 9. Kembali ke versi sebelumnya (rollback)

Di Cloudflare: **Workers & Pages > proyek > Deployments**, pilih deployment lama, klik **Rollback to this deployment**. Di GitHub, riwayat setiap file bisa dilihat dan dikembalikan lewat tab **History**.

## 10. Domain sendiri (opsional)

Di proyek Pages, buka **Custom domains > Set up a custom domain**, masukkan domain (misalnya `paru.domainanda.id`), lalu ikuti instruksi DNS.

## 11. Versi satu file

Bila perlu satu file HTML (misalnya untuk dibagikan offline atau diunggah sebagai artifact):

```
npm run build:single
```

Hasilnya `dist/pulmonology-single.html`, dapat dibuka langsung dengan klik dua kali.

## 12. Persiapan integrasi AI foto toraks

Modul pembacaan foto toraks sudah menyediakan titik sambung:

- Skema temuan: `data/foto-toraks.json` (bagian, item, sisi, zona, kalimat normal).
- Format keluaran: JSON `pfd.cxr-read/v1` (tombol salin JSON di alat Pembacaan Foto Toraks).
- Kait AI: definisikan `window.PFD_CXR_AI = { analyze: async ({image, schema}) => [{section, finding, side, zone}] }` di file JS terpisah, muat sebelum `js/app.js`. Tombol "Analisis AI" akan aktif dan temuan otomatis dicentang, tetap dapat dikoreksi dokter.
- Jangan simpan kunci API di kode front-end. Gunakan backend (misalnya Cloudflare Worker) sebagai perantara ke layanan AI, dan pastikan aspek privasi data pasien terpenuhi.

### MedGemma lewat Colab (sudah terpasang)

1. Deploy folder ini ke Cloudflare Pages (bagian sebelumnya). Fitur ini tidak jalan di artifact claude.ai karena koneksi keluar diblokir di sana.
2. Di Colab, jalankan notebook `medgemma-cxr/medgemma_cxr_colab.ipynb` Sel 1, 2, lalu Sel 4. Salin URL `https://....trycloudflare.com/analyze?k=...` yang tercetak.
3. Di web: Pembacaan Foto Toraks, unggah foto yang sudah dianonimkan, tempel URL, centang konfirmasi anonimisasi, tekan "Analisis dengan MedGemma".
4. URL dan kunci berubah setiap Sel 4 dijalankan dan mati saat sesi Colab berakhir. Jangan bagikan URL lengkapnya.
5. Bila daftar temuan di `data/foto-toraks.json` berubah, ekspor ulang `medgemma-cxr/cxr_schema.json` agar prompt model tetap sama dengan ceklis.
