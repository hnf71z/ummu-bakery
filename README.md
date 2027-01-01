# Toko roti 3D

Pengunjung masuk lewat pintu toko, disambut kasir, diantar ke etalase, lalu menekan roti untuk melihat detail dan memesannya. Pesanan diteruskan ke WhatsApp toko dan dibayar lewat transfer manual.

Dibuat dengan Next.js, React Three Fiber, Tailwind CSS, dan Supabase.

## Menjalankan di komputer sendiri

Perlu Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tanpa Supabase, situs memakai empat produk contoh. Pesanan percobaan disimpan di `.data/pesanan.json`, perubahan harga dan stok di `.data/produk.json`. Keduanya bisa dikelola di `/admin` tanpa masuk. Ini hanya berlaku untuk `npm run dev`. Hapus folder `.data` untuk memulai dari awal.

Untuk versi yang akan diterbitkan, jalankan `npm run build` lalu `npm run start`. Pemeriksaan kode ada di `npm run lint`.

## Mengisi data toko

Semua data toko ada di `lib/toko.ts`.

- `nama` dipakai di papan nama 3D, foto pintu, bilah atas, judul halaman, dan pesan WhatsApp.
- `whatsapp` adalah nomor penerima pesanan, ditulis seperti `6281234567890`, tanpa `+` dan tanpa 0 di depan. Selama kosong, tombol WhatsApp membuka daftar kontak pembeli.
- `alamat` dan `jamBuka` tampil di halaman Cara pesan.
- `contoh` diubah menjadi `false` setelah semua data dan harga asli. Pemberitahuan "Situs contoh" dan label "harga contoh" lalu hilang, mesin pencari boleh menampilkan situs, dan data produk untuk hasil pencarian ikut dikirim.

Logo masih huruf U sementara. Ganti `app/icon.png` (192 x 192), `app/apple-icon.png` (180 x 180), dan `app/favicon.ico` dengan logo asli, nama berkasnya tetap.

## Menyalakan Supabase

1. Buat proyek baru di https://supabase.com.
2. Buka SQL Editor. Tempel seluruh isi `supabase/migrations/0001_init.sql`, lalu tekan Run. Setelah berhasil, lakukan hal yang sama untuk `supabase/migrations/0002_dashboard.sql`, lalu `supabase/migrations/0003_saran_ai.sql`. Urutannya tidak boleh dibalik, dan masing-masing dijalankan sekali saja. Berkas pertama membuat tabel, aturan akses, tempat foto, dan empat produk awal. Berkas kedua menambahkan tanggal terima, cara terima, pencatatan pesanan oleh admin, dan rekap pendapatan. Berkas ketiga membuat tempat menyimpan saran di menu AI Insight.
3. Salin `.env.example` menjadi `.env.local`. Isi alamat proyek dan publishable key, keduanya ada di tombol Connect pada halaman proyek. Jangan memakai secret key, karena kunci itu melewati semua aturan akses dan nilai `NEXT_PUBLIC_` bisa dibaca semua pengunjung.
4. Buat akun admin di Authentication > Users.
5. Daftarkan akun itu sebagai admin. Jalankan perintah ini di SQL Editor dengan email akun tadi:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'email-admin';
   ```

6. Hentikan `npm run dev`, jalankan lagi, lalu masuk di `/admin/masuk`.

Akun yang tidak ada di tabel `admin_users` tidak bisa melihat pesanan.

## Memakai dashboard

Dashboard ada di `/admin`.

- **Ringkasan**: roti yang perlu dibuat, nota yang diantar dan diambil pada tanggal yang dipilih, dan hal yang perlu diperhatikan.
- **Pesanan**: papan untuk memindahkan nota dari Menunggu pembayaran ke Sudah dibayar, Sedang disiapkan, lalu Selesai. Tombol titik tiga memuat status lain, termasuk membatalkan pesanan.
- **Catat pesanan**: untuk pembeli yang memesan lewat WhatsApp, telepon, atau datang ke toko. Nomor WhatsApp boleh kosong.
- **Riwayat**: nota yang selesai atau dibatalkan. Setiap nota bisa dikembalikan ke papan Pesanan.
- **Pendapatan**: total per bulan, grafik per hari, dan roti yang paling laku.
- **AI Insight**: perkiraan roti yang perlu dibuat empat hari ke depan, hari yang ramai dan sepi, dan roti yang bisa ditawarkan. Cara kerjanya ada di [AI Insight](#ai-insight).
- **Produk**: harga, stok, dan saklar Dijual.

Yang perlu diingat:

- Pembeli memilih dikirim atau diambil di toko, tanpa memilih tanggal. Pesanan dari situs masuk dashboard untuk hari pesanan dibuat.
- Tanggal lain hanya bisa dipilih admin di "Catat pesanan", sampai 60 hari ke depan. Batas harinya adalah `HARI_MAKS` di `lib/batas.ts`.
- Stok hanya satu angka untuk semua tanggal. Stok berkurang saat nota ditandai sudah dibayar, dan kembali saat nota yang sudah dibayar dibatalkan.
- Pendapatan dihitung menurut tanggal nota ditandai sudah dibayar, bukan tanggal pesanan masuk. Ongkos kirim, nota yang belum dibayar, dan nota yang dibatalkan tidak ikut dihitung.
- Dashboard memeriksa pesanan baru setiap 20 detik selama halamannya terbuka, lalu menampilkan pemberitahuan dan membunyikan lonceng. Browser baru mengizinkan bunyi setelah halamannya pernah ditekan. Bunyinya bisa dimatikan di halaman Pesanan.
- Pilihan tema terang atau gelap dan pilihan bunyi disimpan per perangkat.

## AI Insight

Semua angka, grafik, dan judul di halaman ini dihitung dashboard. AI hanya menulis kalimat pendek di bawah judulnya, lewat Groq.

1. Buat kunci di https://console.groq.com/keys.
2. Isi `GROQ_API_KEY` di `.env.local`, lalu jalankan ulang `npm run dev`. Di layanan hosting, isi nilai yang sama di pengaturan environment variable. `GROQ_MODEL` boleh kosong, modelnya lalu `openai/gpt-oss-120b`.
3. Buka menu AI Insight, lalu tekan "Perbarui saran". Hasilnya disimpan sampai tombol itu ditekan lagi.

Kunci Groq hanya dibaca di server. Jangan menambahkan awalan `NEXT_PUBLIC_`, karena nilainya lalu bisa dibaca semua pengunjung.

Yang perlu diingat:

- Saran muncul setelah ada penjualan di 14 hari. Kalau bulan yang berjalan belum mencapai itu, dashboard memakai 30 hari terakhir. Hari ini tidak dihitung karena penjualannya belum selesai.
- Perkiraan terjual adalah rata-rata jumlah yang terjual di hari yang sama, dibulatkan ke atas. Hari libur dan pesanan besar belum diperhitungkan.
- Yang dikirim ke Groq hanya nama roti, harga, stok, dan rekap penjualan. Nama, nomor HP, alamat, dan catatan pembeli tidak dikirim.
- Kalimat AI dibuang kalau menyebut angka, hari, atau roti yang tidak ada di datanya. Kalau stok atau penjualan berubah sampai kalimatnya tidak cocok lagi, dashboard memakai kalimat bawaannya sendiri.
- Tanpa kunci Groq, halamannya tetap tampil dengan kalimat bawaan.

## Mengubah produk

Harga, stok, dan saklar Dijual diubah di dashboard, menu Produk. Perubahannya langsung terlihat di toko.

- Roti yang habis: isi stoknya dengan 0. Labelnya menjadi "Habis".
- Roti yang tidak dijual lagi: matikan saklar Dijual. Roti yang punya model 3D tetap terlihat sebagai pajangan, tetapi tidak bisa ditekan.

Nama, foto, dan roti baru diubah lewat Table Editor > `products` di Supabase. Perubahan dari sana terlihat di situs setelah sekitar satu menit.

- Foto: unggah ke bucket `products` di Storage, lalu tempel alamat publiknya ke `foto_url`.
- Roti baru tampil dengan fotonya di baris "Roti lain" sampai dibuatkan model 3D. Caranya ada di bagian "Model roti" di `DESIGN.md`.
- Croissant, brownies, bun keju stroberi, dan cookie cokelat sudah punya model 3D. Modelnya dicari lewat `slug`, jadi jangan mengganti `slug` keempatnya.

## Mengganti lagu

Lagu toko ada di `public/suara/lagu.m4a`. Ganti dengan berkas lain bernama sama. Usahakan di bawah 1 MB, dan ujungnya menyambung ke awalnya karena lagunya diputar berulang. Pakai hanya lagu yang boleh dipakai untuk usaha, lalu perbarui `public/suara/kredit.txt`. Kerasnya diatur oleh `KERAS` di `components/dunia/lagu.ts`.

Lagu baru berbunyi setelah pengunjung menekan sesuatu, karena browser melarang bunyi sebelum itu.

## Menerbitkan situs

Isi nilai di `.env.example` pada layanan hosting sebelum membangun situs. `NEXT_PUBLIC_SITE_URL` adalah alamat situs, dipakai untuk pratinjau tautan dan peta situs. Nilai `NEXT_PUBLIC_` ditanam saat `npm run build`, jadi setiap perubahan perlu build ulang.

Kalau situs terbit sebelum Supabase diatur, pesanan tidak disimpan. Seluruh isinya dititipkan ke pesan WhatsApp pembeli.

## Yang perlu diketahui

- Satu nomor HP bisa membuat paling banyak 5 pesanan per jam. Belum ada captcha.
- Halaman nota bisa dibuka siapa pun yang memegang tautannya. Nomor HP dan alamat tidak ditampilkan di sana.
- Gerak 3D selalu menyala, termasuk untuk pengunjung yang memakai pengaturan Reduce Motion.
- Arah desain, warna, aturan gerak, dan tingkat mutu gambar ada di `DESIGN.md`.
