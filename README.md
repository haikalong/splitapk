# Split Bill: Bayar Patungan

Aplikasi Android untuk mencatat patungan makan atau jalan bareng: utang per pasangan (dua arah saling dikurangi), catat bagi rata atau per menu, pelunasan, riwayat, dan Split cepat dengan hasil berupa gambar.

**V.0.3:** rekening bank/e-wallet anggota dengan tombol Salin, halaman Peringkat pembayar, riwayat Split cepat, tampilan sampai tepi layar, dan sisa pembulatan di bawah Rp1 dianggap lunas.

**V.0.2:** Split cepat bisa dipakai tanpa akun dan hanya tersimpan di HP; kalau belum punya grup, Split cepat tampil sendiri tanpa menu lain. Grup patungan memakai ID anonim per HP (tanpa daftar akun) dan datanya tersimpan di Cloud Firestore (wilayah Jakarta), dengan aturan keamanan di `firestore.rules`.

**Login Google (siap, belum dinyalakan):** kodenya ada di `js/akun.js` dengan saklar `LOGIN_GOOGLE = false`. Untuk menyalakannya: aktifkan provider Google di Firebase, izinkan domain `haikalong.github.io`, daftarkan aplikasi Android `com.haikalong.bayarpatungan` dengan SHA-1 kunci upload (dan kunci Play setelah upload pertama), isi `GOOGLE_WEB_CLIENT_ID`, publikasikan `firestore-google.rules`, lalu ubah saklar ke `true`. Pengguna lama (ID anonim) otomatis tersambung ke akun Google saat pertama kali masuk.

Rilis bertag dibuat lewat Actions → Bangun aplikasi Android → Run workflow → isi `rilis` (misalnya `V.0.4`).

**Versi 1** (semua data hanya di HP pengguna) diarsipkan di branch `versi-1`.

**Rekening dan peringkat:** ketuk nama di bagian Anggota untuk mengisi sampai 2 rekening bank atau e-wallet (tersimpan di `grup/{gid}/profil`, perubahan tercatat di riwayat). Rekening penerima tampil di halaman Pelunasan beserta tombol Salin. Halaman Peringkat dibuka dari Ringkasan.

## Isi repo

- `index.html`: kerangka halaman. Isinya hanya tempat komponen (`data-komponen`) dan `js/pemuat.js`.
- `css/style.css`: seluruh gaya tampilan. Markup tidak memakai `style="..."`, kecuali nilai yang dihitung saat berjalan (lebar batang rekap, warna lingkaran nama di kartu hasil).
- `components/`: potongan HTML per bagian (`header`, `nav`, `halaman-ringkasan`, `halaman-catat`, `halaman-pelunasan`, `halaman-riwayat`, `halaman-split-cepat`, `layar-grup`, `modal-saya`, `modal-hasil`).
- `js/`: kode per fitur. `pemuat.js` memasang semua komponen dulu, lalu menjalankan skrip lain berurutan sesuai daftar `SKRIP`. Urutan itu penting: `inti.js` (pengaturan dan fungsi bantu) paling awal, `mulai.js` paling akhir. File baru harus ditambahkan ke daftar `SKRIP`.

Karena komponen dimuat dengan `fetch`, aplikasi harus dibuka lewat server (GitHub Pages, aplikasi Android, atau `npx serve` di laptop), tidak bisa dengan klik ganda `index.html`.
- `vendor/firebase.mjs`: Firebase JS SDK (app, auth, firestore) yang sudah dibundel, supaya aplikasi tidak bergantung pada CDN.
- `hapus-akun.html`: petunjuk hapus akun (dibutuhkan Google Play).
- `firestore-google.rules`: aturan database untuk mode login Google (belum dipakai).
- `firestore.rules`: aturan keamanan database (ditempel manual di Firebase console → Firestore → Rules).
- `android-app/`: pengaturan Capacitor yang membungkus `index.html` menjadi aplikasi Android (`com.haikalong.bayarpatungan`).
- `.github/workflows/build.yml`: membangun aplikasi otomatis setiap ada perubahan. Hasilnya di halaman Releases:
  - `BayarPatungan.aab` untuk diunggah ke Google Play Console,
  - `BayarPatungan.apk` untuk dipasang langsung di HP.
- `privacy.html`: kebijakan privasi (ditayangkan lewat GitHub Pages).

## Kunci rilis

AAB dan APK rilis ditandatangani dengan kunci unggah yang disimpan di **GitHub Secrets** (`UPLOAD_KEYSTORE_BASE64`, `UPLOAD_KEYSTORE_PASSWORD`, alias `upload`). Kunci ini tidak pernah disimpan di repo. Tanpa secret tersebut, workflow hanya membangun APK uji.

Repo ini terpisah dari versi pribadi (`haikalong/splitbill`) yang tersambung ke Google Sheet.
