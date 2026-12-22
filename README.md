# Split Bill: Bayar Patungan

Aplikasi Android untuk mencatat patungan makan atau jalan bareng: utang per pasangan (dua arah saling dikurangi), catat bagi rata atau per menu, pelunasan, riwayat, dan Split cepat dengan hasil berupa gambar.

Semua data tersimpan **hanya di HP pengguna**. Tidak ada server, akun, iklan, atau analitik. Setiap orang yang memasang aplikasi mulai dari nol.

## Isi repo

- `index.html`: seluruh aplikasi (HTML, CSS, JavaScript dalam satu file).
- `android-app/`: pengaturan Capacitor yang membungkus `index.html` menjadi aplikasi Android (`com.haikalong.bayarpatungan`).
- `.github/workflows/build.yml`: membangun aplikasi otomatis setiap ada perubahan. Hasilnya di halaman Releases:
  - `BayarPatungan.aab` untuk diunggah ke Google Play Console,
  - `BayarPatungan.apk` untuk dipasang langsung di HP.
- `privacy.html`: kebijakan privasi (ditayangkan lewat GitHub Pages).

## Kunci rilis

AAB dan APK rilis ditandatangani dengan kunci unggah yang disimpan di **GitHub Secrets** (`UPLOAD_KEYSTORE_BASE64`, `UPLOAD_KEYSTORE_PASSWORD`, alias `upload`). Kunci ini tidak pernah disimpan di repo. Tanpa secret tersebut, workflow hanya membangun APK uji.

Repo ini terpisah dari versi pribadi (`haikalong/splitbill`) yang tersambung ke Google Sheet.
