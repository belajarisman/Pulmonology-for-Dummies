# Panduan: edit data, uji, dan deploy ke GitHub + Cloudflare Workers

Panduan ini ditulis untuk pemula. Tidak perlu memahami pemrograman untuk memperbarui isi klinis; cukup mengedit file JSON di folder `data/`.

## 1. Kenapa file dipisah?

Sebelumnya semua isi ada dalam satu file `index.html` (sekitar 630 KB). Sekarang dipisah:

- **Isi klinis** (teks algoritma, panduan, regimen, kegawatan onkologi, skema foto toraks) ada di `data/*.json`. Ini yang paling sering diperbarui.
- **Tampilan** ada di `css/app.css`.
- **Logika perhitungan** ada di `js/app.js`.

Keuntungannya: perubahan kecil (misalnya dosis atau teks rekomendasi) cukup di satu file JSON, riwayat perubahan terlihat jelas di GitHub, dan setiap perubahan otomatis tayang lewat Cloudflare Workers.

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
| Panduan (CAP, HAP, TB-HIV, dll.) | panduan.json | `GUIDES.<nama>` |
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
fitur-baru.js: 143 lulus, 0 gagal
smoke.js: ... SMOKE checked 286 fail 0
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

## 7. Menghubungkan ke Cloudflare Workers (pertama kali)

`name` di `wrangler.jsonc` harus sama dengan nama Worker di Cloudflare. Bila berbeda, build gagal. Isi awalnya `pulmonology-for-dummies`.

**Bila sudah punya Worker** (alamat `NAMA.akun.workers.dev` tetap dipakai):

1. Ubah `name` di `wrangler.jsonc` menjadi `NAMA` itu, lalu commit dan push.
2. Di https://dash.cloudflare.com buka **Workers & Pages**, pilih Worker tersebut, lalu **Settings > Builds > Connect**. Bila masih tersambung ke repo lama, putuskan dulu sambungannya di halaman yang sama.
3. Pilih repo baru, branch `main`. Build command dikosongkan, deploy command `npx wrangler deploy`.
4. Push satu commit untuk memicu deploy.

**Bila belum punya Worker:** pilih **Create application > GitHub**, pilih repo ini, pakai pengaturan yang sama, lalu **Save and Deploy**.

Tampilan menu Cloudflare kadang berubah nama.

## 8. Alur memperbarui isi setelahnya

1. Edit file di VS Code (misalnya `data/onkologi.json`).
2. `npm test` (atau cek manual dengan `npm start`).
3. Di GitHub Desktop: tulis ringkasan perubahan (misalnya "Update dosis durvalumab"), klik **Commit to main**, lalu **Push origin**.
4. Cloudflare otomatis membangun ulang. Cek status di **Workers & Pages > proyek > Deployments**.

Tips aman: buat branch baru (GitHub Desktop: **Branch > New branch**) untuk perubahan besar. Branch selain `main` tidak mengubah situs yang sedang tayang.

## 9. Kembali ke versi sebelumnya (rollback)

Di Cloudflare: **Workers & Pages > proyek > Deployments**, pilih deployment lama, klik **Rollback to this deployment**. Di GitHub, riwayat setiap file bisa dilihat dan dikembalikan lewat tab **History**.

## 10. Domain sendiri (opsional)

Di Worker, buka **Settings > Domains & Routes > Add > Custom domain**, masukkan domain (misalnya `paru.domainanda.id`), lalu ikuti instruksi DNS.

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

### Prompt AI online

Alat Pembacaan Foto Toraks menyediakan tombol "Salin prompt" yang dibuat otomatis dari `data/foto-toraks.json`. Tempel prompt itu ke AI online pilihan Anda bersama foto yang sudah dianonimkan; jawabannya mengikuti istilah dan urutan ceklis. Tidak ada koneksi dari web ke layanan AI.

## Formulir masukan ke GitHub Issues

Alurnya: formulir di beranda mengirim ke `/api/saran`, lalu `worker/index.js` di Cloudflare membuat *issue* di repo GitHub. Pengirim tidak perlu akun GitHub. Token hanya disimpan di Cloudflare, tidak pernah di `index.html` atau `js/`.

1. Buat repo GitHub untuk menampung masukan. Pilih **private**, karena isinya dapat memuat kontak pengirim.
2. Di GitHub: Settings > Developer settings > Fine-grained tokens. Batasi pada repo itu saja, dengan izin **Issues: Read and write**. Catat tanggal kedaluwarsanya.
3. Di `wrangler.jsonc`, isi `GITHUB_REPO` dengan `nama-akun/nama-repo`.
4. Simpan token sebagai rahasia: `npx wrangler secret put GITHUB_TOKEN`, lalu tempel token saat diminta. Bisa juga lewat dasbor Cloudflare: Worker > Settings > Variables and Secrets, jenis **Secret**.
5. Deploy, kirim satu masukan uji, lalu periksa tab Issues.

Sebelum langkah ini selesai, formulir menampilkan "Masukan belum terkirim" dan tombol "Salin teks". Belum ada pembatas laju; bila muncul spam, tambahkan aturan *rate limiting* atau Turnstile di Cloudflare. Uji worker: `node tests/worker.mjs`.

## Pemasangan di ponsel dan pemakaian luring

- Buka situs sekali saat daring. Tombol **Pasang di perangkat ini** ada di kaki halaman (Android/Chrome); di iPhone pakai Safari, Bagikan, lalu **Tambah ke Layar Utama**.
- Setelah itu kalkulator dan latihan kasus dapat dibuka tanpa internet. Formulir masukan dan pembaruan isi tetap memerlukan internet.
- Saat daring, aplikasi selalu mengambil versi terbaru lebih dahulu. Versi satu file tidak memiliki fitur ini.
- Uji: `node tests/luring.js`.
