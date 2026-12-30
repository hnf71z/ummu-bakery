# Arah desain toko roti 3D

Dial: ENERGY 3 / RHYTHM 3 / MOTION 3

Toko roti kampung yang bisa dimasuki. Pembeli datang dari pintu depan, disapa kasir, diantar ke etalase, menekan roti yang menarik, lalu membayar di meja kasir. Semua terjadi di satu ruangan 3D yang sama, bukan di halaman yang terpisah-pisah.

Halaman `/admin` sengaja lebih tenang dan tanpa 3D, karena dipakai untuk bekerja. Aturannya ada di bagian Dashboard.

## Suasana

Sore hari di toko roti yang bersih. Cahaya matahari masuk dari roster, jatuh di lantai tegel dan etalase. Peralatannya enamel blirik, notanya nota kontan merah muda, dan kasirnya sopan.

Kata kuncinya hangat, akrab, dan Indonesia. Kalau sebuah unsur bisa dipindah ke toko mana pun di dunia tanpa terasa janggal, unsur itu belum cocok di sini.

## Warna

Nilai aslinya ada di `app/globals.css`.

| Nama | Nilai | Dipakai untuk |
| --- | --- | --- |
| pandan 950, 900, 800 | `#062019`, `#0b3327`, `#0f4637` | Teks, latar gelap, tombol kedua |
| pandan 700, 600, 300 | `#17604b`, `#1f7a5f`, `#9cc4b2` | Garis plat enamel, bingkai isian, tanda halaman yang sedang dibuka |
| enamel, enamel 200 | `#f4f6ef`, `#e3e8dc` | Semua panel di atas adegan 3D, tombol yang tidak aktif |
| nota 100, nota, nota 400, nota 700 | `#fde4e8`, `#f8c6cf`, `#d9808f`, `#96263f` | Kertas nota, garis bawah tautan, harga, pesan galat |
| mentega | `#f7b93e` | Tombol utama, cincin fokus, tanda angka keranjang berubah |

- Hijau pandan dan putih enamel diambil dari peralatan dapur enamel. Merah muda diambil dari kertas nota kontan. Kuning mentega hanya untuk hal yang perlu ditekan atau diperhatikan, jadi jangan dipakai sebagai hiasan.
- Teks harus lolos kontras WCAG AA. Periksa lagi setiap kali menambah pasangan warna.

## Huruf

- **Bagel Fat One** (`font-judul`) untuk nama toko, judul, dan nama roti. Bentuknya gemuk seperti adonan yang mengembang.
- **Gantari** (`font-sans`) untuk semua teks lain. Dirancang di Indonesia dan jelas di ukuran kecil.
- Judul memakai `text-besar` atau `text-sedang`, ukurannya mengikuti lebar layar. Teks biasa 1,0625rem.

## Unsur khas

| Unsur | Kelas | Alasan |
| --- | --- | --- |
| Plat enamel: papan putih bergaris hijau | `plat` | Seperti papan nama dan piring enamel. Tetap terbaca di atas adegan 3D yang ramai. |
| Nota kontan merah muda dengan tepi sobekan | `nota` | Pembeli mengenalinya sebagai bukti pesanan. |
| Balon ucapan | `balon` | Hanya untuk ucapan kasir. |
| Tegel bermotif kawung | `pola-tegel` | Kawung juga ada di muka meja kasir, lubang roster, dan batik kasir. |
| Tautan bergaris bawah merah muda | `tautan` | Menyambung warna nota. |

Sudut panel 1rem dan sudut tombol 0,625rem. Tombol dan isian setinggi paling sedikit 48 piksel, tautan dan tombol kecil 44 piksel, supaya mudah ditekan dengan ibu jari.

## Tata letak

- Layar melebar (perbandingan 19:20 ke atas, varian `lebar`): panel berada di samping adegan.
- Layar tegak: 46% bagian atas layar dibiarkan terbuka untuk adegan 3D (`--jendela`), panelnya bisa digulir ke atas. Kalau seluruh adegan tertutup, kanvasnya berhenti menggambar.
- HP yang dipegang mendatar (varian `pendek`): bilah atasnya dipendekkan.
- Kasir, nampan, mesin kasir, dan etalase tidak boleh terpotong tepi layar atau tertutup panel. Daftarnya ada di `HARUS_TAMPAK` di `tata.ts`. `Jendela` mencatat bagian layar yang kosong, lalu `bingkai.ts` menggeser lensa, dan memperlebar sudut pandang kalau menggeser saja tidak cukup. Di HP tegak, etalase sengaja dilihat dari dekat supaya rotinya cukup besar.
- Papan nama di dinding belakang tampil utuh saat kasir menyapa. Kalau letaknya berubah, foto pintu (`pintu-mendatar.webp` dan `pintu-tegak.webp`) harus diambil ulang, karena papannya terlihat lewat kaca.
- Balon ucapan di meja kasir berada di antara wajah kasir dan panel, di atas layar harga. Kalau tempatnya terlalu sempit, balonnya tidak ditampilkan.
- Sebelum adegan 3D siap, tiap halaman memakai foto tempatnya sendiri (`Latar` di `components/dunia/latar.tsx`): halaman depan di pintu, etalase di etalase, halaman roti di depan rotinya, checkout dan cara pesan di meja kasir, nota di kantong kertasnya. Pembeli yang memuat ulang halaman tidak boleh terlempar kembali ke pintu.
- Semua foto diambil dari adegan 3D yang sama. Letaknya dihitung dengan rumus kamera yang sama (`cocokkan.ts`) sebelum halaman tergambar, jadi pergantiannya tidak meloncat. Label harga menempel di foto itu lewat varian `tertata`. Varian `dunia` baru berlaku setelah adegan 3D-nya siap.
- Fotonya tetap dipakai kalau 3D tidak bisa dibuka. Foto roti di kartu etalase hanya muncul kalau JavaScript mati.
- Kalau pose kamera, isi toko, atau cahayanya berubah, foto di `components/dunia/foto/` harus diambil ulang: tanpa vignette, tanpa nama toko dan angka di mesin kasir, dengan benda diperkecil 0,45 kali (`KECIL` di `latar.tsx`).

## Adegan 3D

Semua ukurannya dalam meter dan ada di `components/dunia/tata.ts`. Kamera berhenti di tujuh tempat: `pintu`, `kasir`, `etalase`, `croissant`, `brownies`, `meja`, dan `selesai`.

- **Cahaya.** Satu gambar siluet roster dipakai untuk pola cahaya di lantai dan untuk berkas cahaya di udara. Karena itu keduanya selalu lurus.
- **Bahan.** Enamel blirik hijau, merah muda, dan putih, dinding plester merah muda, kayu, dan keramik gading. Roti memakai foto asli dari toko.
- **Kasir.** Kerudungnya merah muda, celemeknya hijau pandan, lengannya batik kawung. Kasir menyapa dengan menangkupkan tangan sambil sedikit membungkuk, dan menunjuk dengan telapak terbuka. Jangan diganti dengan telunjuk, karena itu kurang sopan di sini.
- **Mesin kasir** menampilkan total keranjang yang sebenarnya, dan nampannya berisi roti yang sudah dipilih.
- **Suara** mulai setelah tekanan pertama pengunjung, karena browser melarang bunyi sebelum itu. Lagunya karangan asli di `public/suara/lagu.m4a`, bunyi pendek dibuat langsung oleh browser. Saklar "Suara" mematikan keduanya, dan pilihannya diingat. Pengunjung yang menghemat data mulai tanpa suara.

## Gerak

Gerak selalu menyala dan tidak punya tombol penghenti. Ini keputusan pemilik toko dan berlaku juga untuk pengunjung yang memakai pengaturan Reduce Motion.

| Gerak | Lama |
| --- | --- |
| Berjalan dari pintu ke kasir | 6 detik |
| Pindah langsung ke tempat lain | 2,8 detik |
| Ucapan kasir diketik | 34 milidetik per huruf |
| Tombol terisi sebelum kasir mengantar ke etalase | 3,2 detik |
| Satu roti terbang ke keranjang | 0,64 detik, roti berikutnya menyusul 0,11 detik kemudian |
| Keranjang terbang ke angka di bilah atas | 0,66 detik |

- Setiap gerak punya tugas: menunjukkan arah, menjawab tekanan, atau menandai perubahan. Angka keranjang baru berubah setelah keranjangnya sampai.
- Pengunjung tidak pernah dipaksa menunggu. Tautan "Langsung ke etalase" tersedia sejak halaman terbuka.
- Panel dan tombol memakai `--ease-oven`, cepat di awal dan melambat di akhir. Langkah kamera punya ayunannya sendiri di `components/dunia/kamera.tsx`.

## Mutu gambar

| Mutu | Ketajaman | Penghalus tepi | Peta bayangan | Pantulan lantai |
| --- | --- | --- | --- | --- |
| 0, hemat | 1 | tidak ada | 1024 | tidak ada |
| 1, sedang | sampai 1,5 | 2 | 1024 | tidak ada |
| 2, penuh | sampai 1,75 | 4 | 2048 | ada |

- HP dan tablet mulai dari mutu 1, laptop dan komputer dari mutu 2. Perangkat yang melaporkan 4 inti atau kurang, atau memori 3 GB atau kurang, mulai dari mutu 0. iPhone dan iPad tidak dihitung, karena angkanya disamarkan oleh Safari.
- Mutunya turun satu tingkat kalau laju gambar di bawah dua pertiga laju layar selama dua detik. Mode hemat daya yang membatasi layar ke 30 gambar per detik tidak dianggap lambat.
- Kalau kartu grafis mencabut kanvas, adegannya dibangun ulang. Kalau terjadi dua kali dalam 30 detik, atau browsernya tidak mendukung WebGL, halaman memakai foto dan belanja tetap jalan.

Aturan supaya kunjungan pertama tetap cepat:

- Semua bahan 3D disiapkan di balik layar sebelum toko tampil, di `components/dunia/pemanasan.ts`. Bahan yang baru dibuat setelah itu membuat gambar tersendat, jadi buat semuanya di awal dan sembunyikan bendanya sampai diperlukan.
- Semua gambar adegan memakai jenis kanvas yang sama dengan kanvas utama, termasuk pantulan lantai dan potret ruangan. Jenis yang berbeda membuat kartu grafis menyiapkan semua bahan dari awal lagi.
- Merakit shader adalah bagian terlama, jadi bahan yang serupa harus memakai shader yang sama. Bahan polos diberi gambar putih satu titik oleh `pemanasan.ts`. Warna di titik geometri selalu empat angka. Lembaran tipis memakai `duaSisi` dari `geometri.ts`, bukan `DoubleSide`.
- Model rinci roti diunduh setelah toko tampil, kecuali untuk roti yang halamannya dibuka langsung. Sebelum itu, atau kalau unduhannya gagal, rotinya memakai model ringan.

Aturan supaya toko tetap ringan selama dibuka:

- Peta bayangan hanya digambar ulang kalau ada benda berbayang yang bergeser, muncul, atau hilang. Penjaganya ada di `components/dunia/bayangan.ts`.
- Kabut dan berkas cahaya ditelusuri di separuh ukuran layar, lalu dibesarkan dengan memperhatikan tepi benda. Ini bagian termahal di layar besar.
- Benda yang menutupi digambar lebih dulu, ruangan digambar paling akhir. Urutannya ada di `URUTAN`, di `tata.ts`. Tanpa itu, satu piksel di halaman roti diwarnai 1,7 kali, sekarang 1,1 kali.
- Semua roti memakai satu set bahan dari `bahan.tsx` dan selalu berupa `InstancedMesh`, juga kalau rotinya cuma satu.
- Roti di rak samping dipisah per lemari, supaya lemari di belakang pembeli tidak ikut digambar.
- Model rinci hanya dipakai untuk roti yang sedang didekati atau sedang melompat ke keranjang.
- Sudut kotak kayu dan enamel sampai 12 milimeter dipotong satu ruas saja. Selisihnya tidak terlihat dari tempat kamera berhenti.

## Dashboard

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1

Dipakai penjual setiap hari, sering dari HP di dapur. Yang diutamakan adalah angka dan tombol berikutnya, bukan suasana toko. Rancangannya ada di `design/dashboard.figcraft`, gambar tiap layarnya di `design/pratinjau/`.

Komponennya shadcn di `components/ui/`, diberi warna dan huruf toko. Bagian yang khusus dashboard ada di `components/admin/`.

### Warna dashboard

Semua warna memakai token di `app/globals.css`: `:root` untuk tema terang, `.dark` untuk tema gelap. Jangan menulis kode warna langsung di komponen.

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `background`, `card` | `#f4f6ef`, `#ffffff` | `#081a14`, `#0f2820` | Latar halaman, kartu |
| `foreground`, `muted-foreground` | `#0b3327`, `#55675f` | `#eaf1e6`, `#a5bbb0` | Teks utama, teks pendukung |
| `primary` | `#0f4637` | `#217e62` | Tombol utama, pilihan yang aktif |
| `nota-kertas` | `#f8c6cf` | `#5b2735` | Kertas nota |
| `sidebar-primary` | `#f7b93e` | `#f7b93e` | Tombol Catat pesanan dan label Baru |
| `chart-1`, `chart-2` | `#00704c`, `#d9808f` | `#007f58`, `#d9808f` | Croissant, brownies |

- Hijau dan netral dipakai untuk hampir semuanya. Merah muda hanya untuk kertas nota dan brownies di grafik, kuning hanya untuk Catat pesanan, label Baru, dan nota yang menunggu.
- Warna roti di grafik mengikuti rotinya, bukan peringkatnya, jadi tidak bertukar saat urutannya berubah.
- Status selalu memakai ikon dan tulisan, tidak pernah warna saja.
- Tema mengikuti perangkat sampai admin memilih sendiri. Temanya hanya berlaku di `/admin`, tidak pernah di halaman toko.

### Tata letak dashboard

- Bilah samping tampil mulai lebar 64rem dan bisa diciutkan menjadi ikon (Ctrl+B atau Cmd+B). Di bawah itu, menunya pindah ke bawah layar dan Pendapatan masuk ke menu titik tiga.
- Isi halaman menyesuaikan lebar ruangnya sendiri lewat container query di `<main>`, karena ruangnya berubah saat bilah samping diciutkan.
- **Bagel Fat One** hanya untuk nama toko, judul halaman, dan judul nota. Angka dan teks lain memakai **Gantari** dengan `tabular-nums`, supaya kolom angka lurus.
- Kertas nota (`nota-dasbor`) hanya untuk uang dan rincian satu pesanan. Motif kawung (`pola-kawung`) hanya di kaki bilah samping dan halaman masuk.
- Daerah tekan di HP setinggi 44 piksel, termasuk saklar.
- Dashboard mengikuti pengaturan Reduce Motion, berbeda dengan halaman toko.

## Yang masih sementara

- Nama "Ummu Bakery", logo huruf U, alamat, jam buka, harga, dan stok. Tempat menggantinya ada di `README.md`.
- Warna kerudung kasir dipilih supaya cocok dengan nama toko. Kalau namanya berganti, tinjau lagi.
