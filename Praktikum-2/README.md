# Tugas Praktikum 2 — The Knight's Tour

Program untuk menyelesaikan masalah **The Knight's Tour** pada papan catur 8×8, dalam mode **Open Tour** maupun **Closed Tour**. Hasilnya ditampilkan sebagai papan berwarna berisi urutan langkah kuda, rute dalam notasi catur, dan statistik pencarian.

Dibuat menggunakan **C++**, dengan **ANSI escape code** untuk menampilkan warna di terminal.

## Daftar Isi
- [Deskripsi Masalah](#deskripsi-masalah)
- [Cara Menjalankan](#cara-menjalankan)
- [Alur Penggunaan](#alur-penggunaan)
- [Contoh Input & Output](#contoh-input--output)
- [Konsep Algoritma](#konsep-algoritma)
- [Penjelasan Kode](#penjelasan-kode)

## Deskripsi Masalah

![Soal Tugas Praktikum 2](docs/soal-praktikum-2.png)

Sebuah bidak kuda diletakkan pada sebarang kotak di papan catur 8×8. Kuda harus bergerak mengikuti aturan langkah catur (pola huruf L) dan mengunjungi seluruh 64 kotak **tepat satu kali**, dengan dua pilihan kondisi akhir:

1. **Open Tour** — perjalanan berakhir di sebarang kotak.
2. **Closed Tour** — perjalanan berakhir pada *attacking square*, yaitu kotak yang dapat kembali ke kotak awal dalam satu langkah kuda.

Program harus menunjukkan rute perjalanan kuda dari awal hingga akhir.

## Cara Menjalankan

Compile dan jalankan dengan `g++`:

```bash
cd Praktikum-2
g++ algoritma-kuda-tegraf.cpp -o kuda
./kuda
```

## Alur Penggunaan

1. **Pilih menu** — `1` untuk Open Tour, `2` untuk Closed Tour, atau `0` untuk keluar.
2. **Masukkan kotak awal**, dalam salah satu format:
   - notasi catur, contoh `a1`, `e4`, `h8`;
   - baris dan kolom (0–7), contoh `7 0`. Baris 0 adalah baris paling atas (rank 8), kolom 0 adalah kolom paling kiri (file a).

   Jika input tidak valid, program menampilkan pesan error dan meminta input ulang.
3. **Output** yang ditampilkan:
   - **Papan** berisi nomor langkah 1–64 pada setiap kotak. Kotak awal berwarna hijau dan kotak akhir berwarna kuning.
   - **Rute perjalanan** dalam notasi catur, dari langkah 1 sampai 64.
   - **Statistik**: waktu pencarian, jumlah backtrack, jumlah kotak yang dikunjungi, dan apakah kotak akhir dapat kembali ke kotak awal.
4. Program kembali ke menu, sehingga dapat mencoba kotak atau mode lain tanpa menjalankan ulang program.

## Contoh Input & Output

### Open Tour dari kotak `a1` (input `7 0`)

![Open Tour — papan](docs/open-tour-papan.png)

![Open Tour — rute dan statistik](docs/open-tour-rute.png)

Perjalanan berakhir di `e6`, yang tidak dapat kembali ke `a1` dalam satu langkah.

### Closed Tour dari kotak `a1` (input `7 0`)

![Closed Tour — papan](docs/closed-tour-papan.png)

![Closed Tour — rute dan statistik](docs/closed-tour-rute.png)

Perjalanan berakhir di `b3`, yang merupakan *attacking square* dari `a1`, sehingga kuda dapat kembali ke kotak awal.

## Konsep Algoritma

Papan direpresentasikan sebagai matriks 8×8 yang berisi nomor langkah (`-1` berarti belum dikunjungi). Delapan arah langkah kuda disimpan dalam array offset `dx` dan `dy`.

Pencarian menggunakan tiga konsep:

- **Backtracking** — kuda dipindahkan satu langkah demi satu langkah secara rekursif. Jika sebuah jalur menemui jalan buntu sebelum 64 kotak terisi, langkah terakhir dibatalkan (*undo*) dan kandidat berikutnya dicoba.
- **Warnsdorff's heuristic** — dari semua kotak tujuan yang mungkin, dipilih terlebih dahulu kotak dengan jumlah langkah lanjutan (*onward moves*) paling sedikit. Dengan begitu, kotak di sudut dan tepi papan dikunjungi lebih awal sehingga tidak terisolasi.
- **Pruning untuk Closed Tour** — kotak terakhir harus berupa tetangga kotak awal yang belum dikunjungi. Jika semua tetangga kotak awal sudah terisi sebelum papan penuh, jalur tersebut pasti gagal sehingga langsung dihentikan.

Saat 64 kotak terisi, Open Tour langsung dianggap berhasil, sedangkan Closed Tour dicek apakah kotak terakhir berjarak satu langkah kuda dari kotak awal.

## Penjelasan Kode

Seluruh program berada di `algoritma-kuda-tegraf.cpp`.

**Algoritma**
- `inBounds(x, y)` — mengecek apakah koordinat berada di dalam papan.
- `knightMove(x1, y1, x2, y2)` — mengecek apakah dua kotak berjarak satu langkah kuda.
- `countMoves(board, x, y)` — menghitung jumlah langkah lanjutan dari sebuah kotak ke kotak yang belum dikunjungi (dasar Warnsdorff's heuristic).
- `solveTour(...)` — inti program. Mencari tour secara rekursif dengan backtracking, mengurutkan kandidat langkah menggunakan Warnsdorff's heuristic, dan menerapkan pruning untuk Closed Tour.

**Input**
- `readLine(prompt, line)` — menampilkan prompt dan membaca satu baris input.
- `parseSquare(line, x, y)` — mengubah input kotak awal (`e4` atau `4 4`) menjadi koordinat baris dan kolom, serta memvalidasinya.

**Tampilan**
- `toChess(x, y)` — mengubah koordinat baris dan kolom menjadi notasi catur (misal `(0, 0)` → `a8`).
- `printBoard(...)` — menampilkan papan berwarna berisi nomor langkah, label koordinat, dan keterangan kotak awal/akhir.
- `printLine(...)` — mencetak garis pembatas papan.
- `printRoute(route)` — menampilkan rute perjalanan dalam notasi catur.
- `enableTerminal()` — khusus Windows, mengaktifkan UTF-8 dan warna ANSI pada console.

**Program utama**
- `main()` — menampilkan menu, membaca input, menjalankan `solveTour`, mengukur waktu pencarian, lalu menampilkan papan, rute, dan statistik. Diulang hingga pengguna memilih keluar.
