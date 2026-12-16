# Tugas Praktikum 1 — Largest Monotonically Increasing Subsequence

Program visualisasi interaktif untuk mencari **Largest Monotonically Increasing Subsequence** (LIS) dari sebuah urutan bilangan menggunakan **tree**. Proses pembentukan tree dan pencarian LIS ditampilkan langkah demi langkah dalam bentuk animasi.

Dibuat menggunakan **HTML, CSS, dan JavaScript**, dengan **SVG** untuk menggambar tree.

## Daftar Isi
- [Deskripsi Masalah](#deskripsi-masalah)
- [Cara Menjalankan](#cara-menjalankan)
- [Alur Penggunaan](#alur-penggunaan)
- [Contoh Input & Output](#contoh-input--output)
- [Konsep Algoritma](#konsep-algoritma)
- [Penjelasan Kode](#penjelasan-kode)

## Deskripsi Masalah

![Soal Tugas Praktikum 1](docs/soal-praktikum-1.jpg)

Diberikan sebuah urutan bilangan, cari *subsequence* terpanjang yang nilainya **naik secara monoton**. Subsequence adalah urutan bagian yang anggotanya tidak harus bersebelahan, tetapi urutannya tetap sama seperti urutan asal.

Soal merujuk pada contoh di materi (hal. 3), yaitu penggunaan tree untuk mencari LIS dari urutan `4, 1, 13, 7, 0, 2, 8, 11, 3`:

![Tree untuk mencari LIS (hal. 3)](docs/tree-lis-hal-3.jpg)

Panjang LIS dari urutan tersebut adalah **4**, dengan solusi `4 → 7 → 8 → 11`, `1 → 7 → 8 → 11`, `1 → 2 → 8 → 11`, dan `0 → 2 → 8 → 11`.

## Cara Menjalankan

Buka file `index.html` di browser. Bisa juga dari terminal:

```bash
cd praktikum-1
xdg-open index.html
```

Atau melalui local server, lalu buka `http://localhost:8000`:

```bash
python3 -m http.server 8000
```

## Alur Penggunaan

1. **Input** — ketik urutan bilangan pada kolom di kanan atas, dipisah koma, spasi, atau titik koma (contoh: `4, 1, 13, 7, 0, 2, 8, 11, 3`). Bilangan negatif dan desimal diperbolehkan, maksimal 20 bilangan.
2. Tekan **Run** (atau `Enter`) untuk membangun tree dan memutar animasinya. Tombol **Shuffle** mengacak urutan input.
3. Ikuti proses pencarian:
   - **Strip array** di bagian atas menunjukkan bilangan yang sedang dicek; bilangan yang dilewati diberi keterangan (misal `≤ 7`).
   - **Tree** dibangun langkah demi langkah. Saat mencapai leaf, ditampilkan panjang path-nya dibandingkan dengan LIS terbaik sejauh ini.
4. Gunakan kontrol playback di bagian bawah: awal, mundur, play/pause, maju, akhir, slider progress, dan kecepatan (0.5×–4×). Tree dapat di-drag, di-zoom dengan scroll atau tombol `+` `−`, dan tombol **Fit** untuk menyesuaikan tampilan.
5. **Output** — kartu di pojok kanan menampilkan **panjang LIS** dan **semua subsequence** dengan panjang tersebut. Path LIS juga di-highlight pada tree.

**Keyboard shortcut:** `Space` play/pause · `←` `→` langkah · `Home` `End` awal/akhir · `+` `−` zoom · `0` fit.

## Contoh Input & Output

Input `4, 1, 13, 7, 0, 2, 8, 11, 3` setelah animasi selesai:

![Contoh input dan output](docs/contoh-output.png)

Path LIS di-highlight hijau pada tree, dan kartu di kanan bawah menampilkan panjang LIS (**4**) beserta keempat solusinya.

## Konsep Algoritma

LIS dicari dengan membangun **tree** dari urutan bilangan:

- **Root** adalah vertex kosong.
- Child dari root adalah setiap bilangan pada urutan.
- Child dari vertex bernilai `x` (posisi `i`) adalah setiap bilangan **sesudah** posisi `i` yang **lebih besar** dari `x`.

Dengan aturan ini, setiap path dari root ke leaf adalah sebuah increasing subsequence, sehingga **path terpanjang adalah LIS**. Panjang subsequence sama dengan kedalaman (*depth*) leaf.

Tree dibangun dan ditelusuri dengan **DFS (Depth-First Search)** rekursif. Setiap kali mencapai leaf, depth-nya dibandingkan dengan LIS terbaik:
- lebih panjang → LIS terbaik diganti,
- sama panjang → ditambahkan ke daftar solusi,
- lebih pendek → diabaikan.

Karena seluruh kemungkinan ditelusuri, program menemukan **semua** LIS, bukan hanya satu.

## Penjelasan Kode

| File | Isi |
|---|---|
| `index.html` | Struktur halaman: input, strip array, kanvas SVG untuk tree, kartu hasil, dan kontrol playback. |
| `style.css` | Tampilan dan animasi. |
| `script.js` | Seluruh logika program. |

Fungsi-fungsi utama pada `script.js`:

**Input**
- `parse(text)` — mengubah teks input menjadi array bilangan.
- `readInput()` — memvalidasi input (format angka, maksimal 20 bilangan, ukuran tree) dan menampilkan pesan error.
- `countNodes(a)` — menghitung jumlah vertex tree sebelum dibangun, agar tree yang terlalu besar (> 1500 vertex) ditolak.

**Algoritma**
- `build(a)` — inti program. Membangun tree dengan DFS, mencatat LIS terbaik di setiap leaf, dan menyimpan setiap aksi sebagai *step* untuk animasi.
- `pathValues(id)` — mengambil isi subsequence dengan menelusuri parent dari leaf ke root.
- `lisNodeSet(lis)` — mengumpulkan semua vertex yang berada di path LIS untuk di-highlight.

**Visualisasi**
- `layout(k)` — menghitung posisi setiap vertex (leaf berjajar, parent di tengah child-nya).
- `createNodeEl()` / `removeNodeEl()` — menambah/menghapus vertex dan edge pada SVG.
- `frame()` — loop animasi (pergerakan vertex, efek muncul/hilang, kursor, kamera).
- `renderArray()` / `moveCursor()` — menampilkan strip array dan kursor bilangan yang sedang dicek.
- `renderCard()` — menampilkan kartu hasil (panjang LIS dan daftar subsequence).
- `fitTarget()`, `followView()`, `zoomAt()` — pengaturan kamera: auto-fit, pan, dan zoom.

**Kontrol**
- `applyStep(k)` — menampilkan kondisi pada step ke-`k` (vertex yang terlihat, highlight, kursor, label, kartu).
- `play()`, `pause()`, `goTo(k)`, `schedule()` — kontrol playback.
- `load(a)` — memuat urutan baru: membangun tree dan me-reset tampilan.
