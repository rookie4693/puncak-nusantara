# Puncak Nusantara

Kuis Indonesia 15 persinggahan di tiga jalur (Lintas Nusantara dari Sabang sampai Puncak Jaya, Jalur Rempah, dan Lintas Sumatra), dengan 1.259 soal dari 17 kategori, termasuk ekonomi, politik, teknologi, lingkungan, sosial, dan olahraga. Ada edisi musiman yang muncul otomatis menjelang hari besar nasional, tingkat soal yang menyesuaikan kemampuan pemain, Tantangan Harian (lima soal yang sama untuk semua pemain, dengan runtunan), Ulang Soal Salah, Duel dua pemain di satu HP, peta lencana kota, latihan ujian (Wawasan, Nalar, Sikap), rapor per kategori dengan grafik nilai, pengaturan ukuran teks, tema, waktu, animasi, dan suara, serta gambar hasil untuk dibagikan. Tiap persinggahan dan sebagian soal memakai foto asli dari Wikimedia Commons (kredit ada di dalam game, di `src/credits.json`). Fon: Gabarito dan Onest (SIL OFL). Bisa dipasang di HP dan dimainkan tanpa sinyal.

Main: https://rookie4693.github.io/puncak-nusantara/

## Struktur

- `src/` sumber: halaman, gaya, skrip (`app.js`, lalu `extra.js` dan `more.js` yang disisipkan di `/*EXTRA*/`), bank soal (`bank.json`, `sikap.json`, `ffbank.json`), foto (`img/`), kredit foto (`credits.json`), data jalur (`routes.json`), paket musiman (`season.json`), ikon latar, fon
- `build.sh` menyusun `index.html`, `manifest.webmanifest`, dan `sw.js` di akar repo (yang disajikan GitHub Pages)
- `icons/` ikon aplikasi dan gambar pratinjau tautan

Setelah mengubah apa pun di `src/`, jalankan `sh build.sh` lalu commit hasilnya.

## Duel daring (server sendiri)

Mode Duel daring mempertemukan dua HP lewat kode undangan lima huruf. Soal dipilih oleh HP tuan rumah, sedangkan server kecil di `server/` mengatur ruang, waktu 20 detik per soal, dan skor (100 poin untuk jawaban benar, ditambah bonus kecepatan sampai 100 poin).

Pasang di VPS Ubuntu 24.04:

```
curl -fsSL https://raw.githubusercontent.com/rookie4693/puncak-nusantara/main/server/install.sh | sudo bash -s duel.domainmu.com
```

Skrip ini memasang Node.js, Caddy (HTTPS otomatis), dan layanan systemd `puncak-duel`. Setelah itu, isi `src/duel.json` dengan `{"url":"wss://duel.domainmu.com/duel"}` lalu jalankan `sh build.sh`. Untuk mencoba sebelum alamatnya dipasang permanen, buka gim dengan `?duel=wss://duel.domainmu.com/duel` sekali di tiap HP.
