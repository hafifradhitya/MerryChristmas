# 🎄 Merry Christmas — Interactive Holiday Experience

Sebuah website interaktif bertema **Christmas Edition** yang dirancang sebagai kartu ucapan Natal digital multi-tahap (*interactive holiday gift*). Dibangun sepenuhnya menggunakan **HTML, CSS, dan JavaScript** murni tanpa *framework* eksternal, lengkap dengan efek partikel kanvas, objek 3D interaktif, dan audio *music-box* Natal berbasis Web Audio API.

## ✨ Fitur & Alur 6 Tahap

1. **Saklar Lampu & Pohon Natal 3D Interaktif**
   - Dimulai dengan kartu gelap dan tali saklar gantung (`↓ TARIK SAKLAR`) yang berayun halus saat diarahkan kursor.
   - Ketika saklar ditarik, musik Natal otomatis menyala, kartu memudar mulus dari gelap ke terang, pohon Natal 3D menyala bertahap dari bawah ke atas (dapat diputar ke kiri/kanan menggunakan kursor), teks `MERRY CHRISTMAS` berkilau emas, dan kembang api meletus di atas kartu sebelum lanjut ke tahap berikutnya.
2. **Tiket *North Pole Express***
   - Kartu tiket bergaya klasik dengan kilau emas saat disentuh kursor dan potongan kanan (`ADMIT ONE` / `✂ SOBEK TIKET`) yang bisa diseret atau diklik untuk disobek dengan ledakan konfeti.
3. **Galeri Kenangan (*Our Christmas Memories*)**
   - 6 foto bergaya Polaroid dengan *washi tape* dan stiker Natal. Klik setiap foto untuk melihatnya dalam modal *lightbox*. Setelah keenam foto dibuka (`6 /6`), halaman otomatis melanjutkan ke surat ucapan.
4. **Surat Ucapan Natal**
   - Kartu surat bertema krem hangat berisi pesan dan harapan Natal, dilengkapi tombol hati `BUKA KADO 🎁`.
5. **Buka Kado Natal (*Tap Your Christmas Present*)**
   - Kotak kado hijau-emas yang bergoyang halus saat diklik sebelum tutupnya melayang terbuka, melepaskan ledakan sinar warna-warni, ornamen, permen tongkat, bintang emas, dan stiker Natal, lengkap dengan tombol `REPLAY ↺` dan `UCAPAN ✨`.
6. **Ucapan Akhir & Kembang Api (`SEND SOME LOVE`)**
   - Tampilan penutup dengan kluster ikon Natal berpendar emas, tulisan `MERRY CHRISTMAS, CARMEN` berkilau emas, serta tombol hati `SEND SOME LOVE` yang memicu pertunjukan kembang api 6 titik dan menampilkan pesan penutup.

## 🛠️ Tech Stack

- **HTML5** — Struktur semantik 6 tahap & SVG ikon Natal
- **CSS3** — Animasi *keyframe*, transisi berurutan *out → in*, gradien kilau emas, dan tata letak responsif
- **Vanilla JavaScript** — Kanvas latar (topi Santa jatuh & bintang berkelip), kanvas efek (konfeti, ledakan kado, kembang api gradien), proyeksi pohon Natal 3D interaktif, serta *synthesizer* *music-box* Web Audio API

## 🚀 Cara Menjalankan Secara Lokal

1. *Clone* repositori ini:
   ```bash
   git clone https://github.com/hafifradhitya/MerryChristmas.git
   cd MerryChristmas
   ```
2. Jalankan server statis lokal (misalnya menggunakan Python):
   ```bash
   python -m http.server 8125
   ```
3. Buka `http://localhost:8125` di browser.
