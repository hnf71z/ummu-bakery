# Arah desain toko roti 3D

Dial: ENERGY 3 / RHYTHM 3 / MOTION 3

Toko roti kampung yang bisa dimasuki. Pembeli datang dari pintu depan, disapa kasir, diantar ke etalase, menekan roti yang menarik, lalu membayar di meja kasir. Semua terjadi di satu ruangan 3D yang sama, bukan di halaman yang terpisah-pisah.

Halaman `/admin` sengaja lebih tenang dan tanpa 3D, karena dipakai untuk bekerja. Aturannya ada di bagian Dashboard.

## Suasana

Sore hari di toko roti yang bersih. Cahaya matahari masuk dari roster, jatuh di lantai tegel dan etalase. Peralatannya enamel blirik, notanya nota kontan merah muda, dan kasirnya sopan.

Kata kuncinya hangat, akrab, dan Indonesia. Kalau sebuah unsur bisa dipindah ke toko mana pun di dunia tanpa terasa janggal, unsur itu belum cocok di sini.

## Warna

Nilai aslinya ada di `app/tema.css`.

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
- Halaman roti punya deretan semua roti (`components/belanja/pilih-roti.tsx`) tepat di atas kartu harganya, supaya pembeli bisa berganti roti tanpa kembali ke etalase. Roti di etalase tidak bisa diandalkan untuk itu, karena tertutup roti yang sedang dipajang. Di layar tegak tinggi deretannya diambil dari bagian layar yang terbuka (`--baris-atas` di `globals.css`, `BARIS_ATAS` di `bingkai.ts`), jadi tombol "Masukkan keranjang" tidak turun.
- Di layar tegak, roti yang dipajang mengecil sendiri kalau ruang di atas deretan itu tidak cukup. Ukuran tiap roti ada di `ROTI_TEGAK` di `ukuran.ts`. Tombol putarnya di kiri dan kanan roti, tidak di depannya.
- Di checkout, total dan tombol "Isi data pesanan" menempel di tepi bawah layar selama notanya belum habis digulir. Tanpa itu, pembeli tidak tahu masih ada data yang harus diisi di bawah nota. Tombolnya hilang mulai lebar 80rem, karena di sana isiannya berada di samping nota.
- HP yang dipegang mendatar (varian `pendek`): bilah atasnya dipendekkan.
- Label harga menggantung di tepi rak, di bawah rotinya. Nama dan harga bersusun, dan baru sebaris di layar yang luas (varian `luas`). Empat label harus muat tanpa saling menimpa, dari HP 320 piksel sampai layar lebar.
- Kabar "Menyiapkan toko 3D" dan "Toko 3D tidak bisa dibuka" berada di bawah nama toko selama pembeli di etalase, karena pojok kiri bawah dipakai label brownies.
- Kasir, nampan, mesin kasir, dan etalase tidak boleh terpotong tepi layar atau tertutup panel. Daftarnya ada di `HARUS_TAMPAK` di `tata.ts`. `Jendela` mencatat bagian layar yang kosong, lalu `bingkai.ts` menggeser lensa, dan memperlebar sudut pandang kalau menggeser saja tidak cukup. Di HP tegak, etalase sengaja dilihat dari dekat supaya rotinya cukup besar.
- Papan nama di dinding belakang tampil utuh saat kasir menyapa. Kalau letaknya berubah, foto pintu (`pintu-mendatar.webp` dan `pintu-tegak.webp`) harus diambil ulang, karena papannya terlihat lewat kaca.
- Balon ucapan di meja kasir berada di antara wajah kasir dan panel, di atas layar harga. Kalau tempatnya terlalu sempit, balonnya tidak ditampilkan.
- Sebelum adegan 3D siap, tiap halaman memakai foto tempatnya sendiri (`Latar` di `components/dunia/latar.tsx`): halaman depan di pintu, etalase di etalase, halaman roti di depan rotinya, checkout dan cara pesan di meja kasir, nota di kantong kertasnya. Pembeli yang memuat ulang halaman tidak boleh terlempar kembali ke pintu.
- Semua foto diambil dari adegan 3D yang sama. Letaknya dihitung dengan rumus kamera yang sama (`cocokkan.ts`) sebelum halaman tergambar, jadi pergantiannya tidak meloncat. Label harga menempel di foto itu lewat varian `tertata`. Varian `dunia` baru berlaku setelah adegan 3D-nya siap.
- Fotonya tetap dipakai kalau 3D tidak bisa dibuka. Foto roti di kartu etalase hanya muncul kalau JavaScript mati.
- Kalau pose kamera, isi toko, atau cahayanya berubah, foto di `components/dunia/foto/` harus diambil ulang: tanpa vignette, tanpa nama toko dan angka di mesin kasir, dengan benda diperkecil 0,45 kali (`KECIL` di `latar.tsx`).

## Adegan 3D

Semua ukurannya dalam meter dan ada di `components/dunia/tata.ts`. Kamera berhenti di sembilan tempat: `pintu`, `kasir`, `etalase`, `croissant`, `brownies`, `bun-keju-stroberi`, `cookie-cokelat`, `meja`, dan `selesai`.

- **Cahaya.** Satu gambar siluet roster dipakai untuk pola cahaya di lantai dan untuk berkas cahaya di udara. Karena itu keduanya selalu lurus. Berkas di udara hanya terang ke arah datangnya matahari (`fase` di `kabut.ts`), supaya roti yang gelap tidak tertutup selubung pucat.
- **Bahan.** Enamel blirik hijau, merah muda, dan putih, dinding plester merah muda, kayu, dan keramik gading. Roti memakai foto asli dari toko. Kaca etalase dan pintu (`bening`) berwarna dasar hitam, artinya tanpa warna sendiri. Kaca yang berwarna terang ikut menyala kena lampu, dan brownies di baliknya tampak abu-abu.
- **Kasir.** Kerudungnya merah muda, celemeknya hijau pandan, lengannya batik kawung. Kasir menyapa dengan menangkupkan tangan sambil sedikit membungkuk, dan menunjuk dengan telapak terbuka. Jangan diganti dengan telunjuk, karena itu kurang sopan di sini. Lengan bajunya berpangkal di pusat bulatan bahu badannya (`BAHU` di `boneka-kasir.ts`), dan tangannya keluar dari manset yang berongga. Kalau model badannya berubah, ukur lagi bulatan bahu itu. Tanpa itu lengannya terlihat terpotong. Saat mencatat, tangan dan ujung penanya berada di atas kertas.
- **Mesin kasir** menampilkan total keranjang yang sebenarnya, dan nampannya berisi roti yang sudah dipilih.
- **Suara** mulai setelah tekanan pertama pengunjung, karena browser melarang bunyi sebelum itu. Lagunya karangan asli di `public/suara/lagu.m4a`, bunyi pendek dibuat langsung oleh browser. Saklar "Suara" mematikan keduanya, dan pilihannya diingat. Pengunjung yang menghemat data mulai tanpa suara.

### Model roti

Semua roti di toko berupa model 3D dengan tekstur dari foto aslinya. Satu produk punya satu model, jadi hanya satu roti yang terbang ke depan pembeli. Tiap model punya empat berkas di `public/dunia/`. Model brownies bernama `brownies-bola`.

| Berkas | Isi | Ukuran |
| --- | --- | --- |
| `<nama>.glb` | Model rinci untuk halaman roti dan lompatan ke keranjang | 12.000 sampai 16.000 segitiga, di bawah 140 KB |
| `<nama>-kecil.glb` | Node `kecil` untuk etalase, keranjang, dan nampan. Node `mini` untuk rak | sekitar 2.200 dan 640 segitiga, di bawah 30 KB |
| `<nama>.webp` | Tekstur penuh, diunduh bersama model rinci | sisi terpanjang 1280 sampai 1536 piksel, sekitar 100 KB atau kurang |
| `<nama>-kecil.webp` | Tekstur yang sama, dipakai sejak toko tampil sampai tekstur penuhnya datang | lebar 384 sampai 448 piksel, di bawah 25 KB |

- Lebar model 1, tengahnya di titik nol, muka yang dilihat pembeli menghadap +Z, dan sisi atasnya +Y.
- Bahan utamanya bernama `badan`. Bagian yang kilapnya berbeda memakai bahan sendiri: `bola` di brownies (bola cokelat dan glasirnya), `krim` dan `selai` di bun, `taburan` di cookie. Kilapnya diatur di tabel `RUPA` di `aset.ts`.
- Foto croissant dan brownies hanya memperlihatkan muka depannya, jadi sisi lainnya disusun dari potongan foto itu, bukan dengan menarik gambar tepinya. Lipatan croissant menyambung dari depan lewat samping ke belakang. Kedua ujung brownies memakai remah dari muka depannya, dan kacang di atasnya butiran 3D satu per satu.
- Dasar brownies rata, jadi baloknya duduk di loyang dan tidak disandarkan (`rata` di `BENTUK`, `susun-roti.tsx`).
- Bun dan cookie bulat pipih dengan isi di muka atas. Keduanya dipajang rebah ke belakang supaya isinya terlihat, dan masing-masing diputar sedikit berbeda supaya tidak kembar.
- Semua roti berputar di poros tegak saat digeser di halamannya, jadi sisi belakang dan alasnya terlihat. Alas model baru harus menyatu dengan badannya, tanpa celah.
- Tekstur alas bun dan cookie ada di keempat sudut gambarnya, seperempat alas di tiap sudut.
- Sumber keempat roti ada di `design/model/`, buka dengan Blender 5.3 atau yang lebih baru. Model rinci ada di koleksi `rinci`, model ringannya di koleksi `ringan` yang disembunyikan. Ekspor tiap koleksi sebagai satu GLB tanpa gambar dan tanpa "+Y Up". Lalu kecilkan keduanya:

  ```bash
  npx -y @gltf-transform/cli@4.5.1 meshopt masuk.glb keluar.glb --level high --quantize-position 14 --quantize-normal 10 --quantize-texcoord 14
  ```

- Tekstur kecil dibuat dari tekstur penuhnya, dengan lebar 384 untuk croissant dan brownies, dan 448 untuk bun dan cookie. Di etalase, bedanya dengan yang lebih besar tidak terlihat. Jalankan dari folder proyek, dengan nama roti dan lebarnya:

  ```bash
  node -e 'const [, n, lebar] = process.argv; require("sharp")(`public/dunia/${n}.webp`).resize(+lebar).webp({ quality: 64, effort: 6 }).toFile(`public/dunia/${n}-kecil.webp`)' croissant 384
  ```

Model kasir (`kasir.glb`) ikut ditunggu sebelum toko tampil, jadi segitiganya dikurangi sampai 35% dulu, sekitar 12.000. Untuk model baru, jalankan ini sebelum perintah `meshopt` di atas, lalu pakai `--quantize-normal 8`:

```bash
npx -y @gltf-transform/cli@4.5.1 simplify masuk.glb keluar.glb --ratio 0.35 --error 0.002
```

Menambah roti yang punya model:

1. Simpan keempat berkasnya, lalu tambahkan namanya di `namaRoti` di `berkas.ts` dan `slug`-nya di `lib/model.ts`.
2. Jalankan `npx tsc --noEmit`. Setiap tabel yang belum diisi muncul sebagai galat: letak kamera, loyang, ukuran di pajangan, ukuran di layar tegak, dan foto latar.
3. Etalase punya empat loyang dan semuanya sudah terisi. Roti kelima perlu loyang baru di `LOYANG` dan `etalase.tsx`.
4. Ambil ulang foto latar, karena isi etalase dan rak terlihat di semuanya.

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
| 0, hemat | laptop 0,85, HP ditimbang | tidak ada | 1024 | tidak ada |
| 1, sedang | laptop 1,2, HP ditimbang | 2 | 1024 | tidak ada |
| 2, penuh | laptop 1,5, HP ditimbang | 4, atau 2 di layar yang rapat | 2048 | ada |

- Ketajaman adalah jumlah titik kanvas per titik halaman, diatur di `ketajaman.ts`. Di laptop hanya mengikuti mutu, dan penghalus tepinya tetap seperti semula.
- HP menimbang dirinya sendiri sebelum toko tampil: tempat yang akan terlihat digambar beberapa kali di balik foto, di ketajaman tertinggi. HP yang kencang memakai 2,5 dan naik ke mutu penuh. HP yang lebih lambat memakai dua angka: setajam yang masih lancar selagi kamera bergerak, dan lebih tajam begitu tokonya diam. Setelah ditimbang angkanya tidak pernah di bawah 1,5, atau 1 di mutu 0.
- HP yang kemudian tersendat ketajamannya dikurangi seperempat tiap kali, paling rendah 1.
- HP dan tablet mulai dari mutu 1, laptop dan komputer dari mutu 2. Perangkat yang melaporkan 4 inti atau kurang, atau memori 3 GB atau kurang, mulai dari mutu 0. iPhone dan iPad tidak dihitung, karena angkanya disamarkan oleh Safari.
- Mutunya turun satu tingkat kalau laju gambar di bawah dua pertiga laju layar selama dua detik. Mode hemat daya yang membatasi layar ke 30 gambar per detik tidak dianggap lambat.
- Berkas model dan tekstur yang gagal diunduh dicoba tiga kali. Kalau tetap gagal, halaman memakai foto. Model rinci tidak wajib, jadi tanpa berkasnya roti memakai model ringan.
- Kalau kartu grafis mencabut kanvas, adegannya dibangun ulang. Kalau terjadi dua kali dalam 30 detik, atau browsernya tidak mendukung WebGL, halaman memakai foto dan belanja tetap jalan.

Aturan supaya kunjungan pertama tetap cepat:

- Semua bahan 3D disiapkan di balik layar sebelum toko tampil, di `components/dunia/pemanasan.ts`. Bahan yang baru dibuat setelah itu membuat gambar tersendat, jadi buat semuanya di awal dan sembunyikan bendanya sampai diperlukan.
- Semua gambar adegan memakai jenis kanvas yang sama dengan kanvas utama, termasuk pantulan lantai dan potret ruangan. Jenis yang berbeda membuat kartu grafis menyiapkan semua bahan dari awal lagi.
- Merakit shader adalah bagian terlama, jadi bahan yang serupa harus memakai shader yang sama. Bahan polos diberi gambar putih satu titik oleh `pemanasan.ts`. Warna di titik geometri selalu empat angka. Lembaran tipis memakai `duaSisi` dari `geometri.ts`, bukan `DoubleSide`.
- Model rinci dan tekstur penuhnya diunduh setelah toko tampil, satu per satu, sejak pembeli berjalan ke kasir. Roti yang sedang didatangi didahulukan. Kalau halaman rotinya dibuka langsung, keduanya ikut ditunggu. Sebelum itu, atau kalau unduhannya gagal, rotinya memakai model ringan dan tekstur kecil.
- Berkas toko diunduh bersamaan dengan kode 3D-nya, lewat `pesanAwal()` di `berkas.ts`. Berkas baru yang diperlukan sejak toko tampil ditambahkan di sana dan di `muatAset()`.
- `pesanAwal()` membaca stasiun dari `data-stasiun` di `Latar`. Halaman baru yang bisa dibuka langsung harus memakai `Latar`, supaya berkas yang diunduh lebih dulu tidak keliru.
- Adegan 3D tidak dimuat lewat `Suspense`, `use()`, atau `next/dynamic`. React menahan isi yang baru siap sampai 300 milidetik di tiap lapisnya.
- GLB dibaca oleh `glb.ts`, yang hanya mengenal berkas hasil perintah `meshopt` di atas. `GLTFLoader` menambah 17 KB.
- CSS toko (`app/globals.css`) ditanam di HTML, jadi harus tetap kecil. Gaya dashboard ada di `app/admin/dasbor.css`, dan yang dipakai keduanya di `app/tema.css`.
- Bagel Fat One disimpan di `lib/` sebagai potongan Latin saja. Lewat `next/font/google`, 90 potongan Hangul ikut masuk ke CSS.
- Alamat berkasnya memuat sidik isi folder `public/dunia/`, yang dihitung oleh `next.config.ts`. Browser menyimpannya selama setahun dan tidak mengunduhnya lagi di kunjungan berikutnya. Berkas boleh diganti tanpa mengganti namanya.
- Adegan dipasang lewat `Kanvas` di `kanvas.tsx`, bukan `<Canvas>` dari React Three Fiber, supaya bagian three.js yang tidak dipakai tidak ikut terunduh. Elemen three.js yang baru pertama kali dipakai harus didaftarkan di berkas itu.

Aturan supaya toko tetap ringan selama dibuka:

- Peta bayangan hanya digambar ulang kalau ada benda berbayang yang bergeser, muncul, atau hilang, dan paling sering di tiap gambar kedua. Penjaganya ada di `components/dunia/bayangan.ts`.
- Pantulan lantai hanya digambar kalau karpetnya terlihat. `pengintip.ts` menanyakannya ke kartu grafis.
- Lampu yang cahayanya tidak sampai ke sebuah titik tidak dihitung di titik itu. `cahaya.ts` mengubah potongan shader three.js untuk ini, jadi periksa lagi setiap kali three.js diperbarui.
- Empat detik setelah semuanya diam, toko cukup digambar 30 kali per detik. Begitu kamera bergerak atau ada yang ditekan, lajunya kembali penuh. Pengaturnya ada di `irama.ts`.
- Di HP yang layarnya 120 kali per detik, toko digambar paling sering 60 kali per detik.
- Selagi halaman digulir di toko yang diam, HP berhenti menggambar toko, supaya gulirannya mulus.
- Kanvas utama memakai warna 11 bit tanpa kanal alfa, separuh memori jenis yang biasa. Jenisnya dipasang di `efek.tsx` setelah semua `addPass`. Kalau dipasang sebelum itu, bloom-nya rusak.
- Kabut dan berkas cahaya ditelusuri di separuh ukuran layar, lalu dibesarkan dengan memperhatikan tepi benda. Ini bagian termahal di layar besar. Bloom juga dimulai dari separuh ukuran layar.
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

Semua warna memakai token di `app/admin/dasbor.css`: `:root` untuk tema terang, `.dark` untuk tema gelap. Jangan menulis kode warna langsung di komponen.

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `background`, `card` | `#f4f6ef`, `#ffffff` | `#081a14`, `#0f2820` | Latar halaman, kartu |
| `foreground`, `muted-foreground` | `#0b3327`, `#55675f` | `#eaf1e6`, `#a5bbb0` | Teks utama, teks pendukung |
| `primary` | `#0f4637` | `#217e62` | Tombol utama, pilihan yang aktif |
| `nota-kertas` | `#f8c6cf` | `#5b2735` | Kertas nota |
| `sidebar-primary` | `#f7b93e` | `#f7b93e` | Tombol Catat pesanan dan label Baru |
| `chart-1`, `chart-2` | `#00704c`, `#d9808f` | `#007f58`, `#d9808f` | Croissant, brownies |
| `sorotan`, `sorotan-foreground`, `sorotan-redup` | `#0f4637`, `#f4f6ef`, `#c9dcd1` | `#1a4e3d`, `#eaf1e6`, `#bad2c6` | Panel stok di AI Insight: latar, teks, teks pendukung |

- Hijau dan netral dipakai untuk hampir semuanya. Merah muda hanya untuk kertas nota dan brownies di grafik, kuning hanya untuk Catat pesanan, label Baru, nota yang menunggu, dan tombol di halaman masuk.
- Warna roti di grafik mengikuti rotinya, bukan peringkatnya, jadi tidak bertukar saat urutannya berubah.
- Status selalu memakai ikon dan tulisan, tidak pernah warna saja.
- Tema mengikuti perangkat sampai admin memilih sendiri. Temanya hanya berlaku di `/admin`, tidak pernah di halaman toko.

### Tata letak dashboard

- Bilah samping tampil mulai lebar 64rem dan bisa diciutkan menjadi ikon (Ctrl+B atau Cmd+B). Di bawah itu, menunya pindah ke bawah layar, lalu Pendapatan dan AI Insight masuk ke menu titik tiga.
- AI Insight punya satu panel hijau penuh (`sorotan`) untuk saran yang paling mendesak, yaitu stok. Saran lain memakai kartu biasa. Jangan menambah panel `sorotan` kedua di halaman yang sama.
- Foto roti di panel itu sengaja keluar sedikit dari tepi atas loyangnya. Satu kotak mewakili sejumlah roti: penuh kalau stoknya ada, garis tepi kalau masih perlu dibuat.
- Selama AI menulis ulang, hanya kalimatnya yang berubah menjadi balok. Angka dan grafik tetap terbaca.
- Isi halaman menyesuaikan lebar ruangnya sendiri lewat container query di `<main>`, karena ruangnya berubah saat bilah samping diciutkan.
- **Bagel Fat One** hanya untuk nama toko, judul halaman, dan judul nota. Angka dan teks lain memakai **Gantari** dengan `tabular-nums`, supaya kolom angka lurus.
- Kertas nota (`nota-dasbor`) hanya untuk uang dan rincian satu pesanan. Motif kawung (`pola-kawung`) hanya di kaki bilah samping dan halaman masuk.
- Halaman masuk (`components/admin/pintu.tsx`) berwarna sama di tema terang dan gelap. Mulai lebar 64rem, logo di kiri dan formulir di kanan langsung di atas corak, tanpa kartu. Di bawah itu, coraknya hanya pita setinggi 24 piksel di tepi atas dan bawah. Selama mengetik di HP, logonya disembunyikan supaya tombol Masuk tidak tertutup papan ketik.
- Daerah tekan di HP setinggi 44 piksel, termasuk saklar.
- Dashboard mengikuti pengaturan Reduce Motion, berbeda dengan halaman toko.

## Yang masih sementara

- Nama "Ummu Bakery", logo huruf U, alamat, jam buka, harga, dan stok. Tempat menggantinya ada di `README.md`.
- Warna kerudung kasir dipilih supaya cocok dengan nama toko. Kalau namanya berganti, tinjau lagi.
