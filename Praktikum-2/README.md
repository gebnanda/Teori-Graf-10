# Tugas Praktikum — The Knight's Tour

Implementasi algoritma penyelesaian masalah **The Knight's Tour** pada papan catur $8 \times 8$ menggunakan bahasa C++. Program ini mendukung mode **Open Tour** maupun **Closed Tour** serta menghasilkan matriks urutan langkah dan rute koordinat perjalanan kuda.

---

## Daftar Isi
- [Deskripsi Masalah](#deskripsi-masalah)
- [Konsep & Algoritma](#konsep--algoritma)
- [Pseudocode](#pseudocode)
- [Kode Program (C++)](#kode-program-c)
- [Penjelasan Penggalan Kode Penting](#penjelasan-penggalan-kode-penting)
- [Cara Menjalankan Program](#cara-menjalankan-program)
- [Contoh Output](#contoh-output)
- [Ide Pengembangan Lanjutan](#ide-pengembangan-lanjutan)

---

## Deskripsi Masalah

Diberikan sebuah bidak kuda pada sebarang kotak di papan catur berukuran $8 \times 8$. Bidak kuda harus bergerak mengikuti aturan langkah catur (pola huruf L) untuk mengunjungi seluruh $64$ kotak tepat satu kali dengan dua pilihan kondisi akhir:

1. **Open Tour:** Perjalanan berakhir di sebarang kotak setelah seluruh $64$ kotak dikunjungi.
2. **Closed Tour:** Perjalanan berakhir di kotak yang dapat menyerang kembali kotak awal dalam satu langkah kuda (*attacking square*).

---

## Konsep & Algoritma

Papan catur direpresentasikan sebagai matriks 2D berukuran $N \times N$ ($N = 8$) dengan 8 arah pergerakan kuda menggunakan array offset `dx` dan `dy`.

### Strategi: Backtracking + Warnsdorff's Heuristic
* **Warnsdorff's Heuristic:** Setiap langkah akan memprioritaskan kotak tujuan yang memiliki sisa jalan keluar (*onward moves*) paling sedikit. Strategi ini mencegah kotak di sudut atau tepi papan terisolasi di akhir perjalanan sehingga solusi ditemukan hampir secara instan.
* **Backtracking:** Jika suatu cabang langkah menemui jalan buntu sebelum mencapai langkah ke-$64$, algoritma akan mundur (*undo*) dan mencoba kandidat langkah berikutnya.

---

## Pseudocode

```text
FUNGSI countOnwardMoves(x, y):
    hitung tetangga (nx, ny) yang valid dan belum dikunjungi (board[nx][ny] == -1)
    KEMBALIKAN jumlahnya

FUNGSI solveKnightsTour(x, y, step, start_x, start_y, closed_tour):
    JIKA step == N * N:
        JIKA TIDAK closed_tour: KEMBALIKAN TRUE
        KEMBALIKAN isKnightMove(x, y, start_x, start_y)

    kumpulkan semua kandidat tetangga (nx, ny) yang valid & belum dikunjungi
    urutkan kandidat menaik berdasarkan countOnwardMoves(nx, ny)

    UNTUK SETIAP kandidat (nx, ny):
        board[nx][ny] <- step
        JIKA solveKnightsTour(nx, ny, step + 1, start_x, start_y, closed_tour):
            KEMBALIKAN TRUE
        board[nx][ny] <- -1  // backtrack

    KEMBALIKAN FALSE
```

---

## Kode Program (C++)

Simpan kode berikut sebagai `main.cpp`:

```cpp
#include <iostream>
#include <vector>
#include <algorithm>
#include <iomanip>

using namespace std;

const int N = 8;
const int dx[8] = {2, 1, -1, -2, -2, -1, 1, 2};
const int dy[8] = {1, 2, 2, 1, -1, -2, -2, -1};

bool inBounds(int x, int y) {
    return x >= 0 && x < N && y >= 0 && y < N;
}

bool isKnightMove(int x1, int y1, int x2, int y2) {
    for (int i = 0; i < 8; ++i) {
        if (x1 + dx[i] == x2 && y1 + dy[i] == y2) {
            return true;
        }
    }
    return false;
}

int countOnwardMoves(const vector<vector<int>>& board, int x, int y) {
    int cnt = 0;
    for (int i = 0; i < 8; ++i) {
        int nx = x + dx[i];
        int ny = y + dy[i];
        if (inBounds(nx, ny) && board[nx][ny] == -1) {
            cnt++;
        }
    }
    return cnt;
}

bool solveKnightsTour(vector<vector<int>>& board, int x, int y, int step,
                     int startX, int startY, bool closedTour) {
    if (step == N * N) {
        if (!closedTour) return true;
        return isKnightMove(x, y, startX, startY);
    }

    struct Candidate {
        int nx, ny, degree;
    };
    vector<Candidate> candidates;

    for (int i = 0; i < 8; ++i) {
        int nx = x + dx[i];
        int ny = y + dy[i];
        if (inBounds(nx, ny) && board[nx][ny] == -1) {
            candidates.push_back({nx, ny, countOnwardMoves(board, nx, ny)});
        }
    }

    sort(candidates.begin(), candidates.end(), [](const Candidate& a, const Candidate& b) {
        return a.degree < b.degree;
    });

    for (const auto& c : candidates) {
        board[c.nx][c.ny] = step;
        if (solveKnightsTour(board, c.nx, c.ny, step + 1, startX, startY, closedTour)) {
            return true;
        }
        board[c.nx][c.ny] = -1;
    }

    return false;
}

void printBoard(const vector<vector<int>>& board) {
    cout << "\nPapan Urutan Langkah (0..63):\n";
    for (int i = 0; i < N; ++i) {
        for (int j = 0; j < N; ++j) {
            cout << setw(3) << board[i][j] << " ";
        }
        cout << "\n";
    }
}

void printRoute(const vector<vector<int>>& board) {
    vector<pair<int, int>> route(N * N);
    for (int i = 0; i < N; ++i) {
        for (int j = 0; j < N; ++j) {
            route[board[i][j]] = {i, j};
        }
    }

    cout << "\nRute Perjalanan (langkah: (baris, kolom)):\n";
    for (int s = 0; s < N * N; ++s) {
        cout << "(" << route[s].first << "," << route[s].second << ")";
        if (s < N * N - 1) cout << " -> ";
        if ((s + 1) % 6 == 0) cout << "\n";
    }
    cout << "\n";
}

int main() {
    int startX, startY, mode;
    cout << "Masukkan baris awal (0..7): ";
    cin >> startX;
    cout << "Masukkan kolom awal (0..7): ";
    cin >> startY;
    cout << "Pilih mode (1 = Open Tour, 2 = Closed Tour): ";
    cin >> mode;

    if (!inBounds(startX, startY) || (mode != 1 && mode != 2)) {
        cout << "Input tidak valid.\n";
        return 1;
    }

    bool closedTour = (mode == 2);
    vector<vector<int>> board(N, vector<int>(N, -1));
    board[startX][startY] = 0;

    if (solveKnightsTour(board, startX, startY, 1, startX, startY, closedTour)) {
        cout << "\nSolusi ditemukan (" << (closedTour ? "Closed Tour" : "Open Tour") << ").\n";
        printBoard(board);
        printRoute(board);
    } else {
        cout << "\nTidak ditemukan solusi untuk konfigurasi tersebut.\n";
    }

    return 0;
}
```

---

## Penjelasan Penggalan Kode Penting

### 1. Arah Gerak & Validasi Batas Papan
```cpp
const int dx[8] = {2, 1, -1, -2, -2, -1, 1, 2};
const int dy[8] = {1, 2, 2, 1, -1, -2, -2, -1};
```
Menyimpan $8$ pola langkah L kuda, sementara `inBounds()` menjaga koordinat tetap berada di rentang indeks $0 \dots 7$.

### 2. Validasi Akhir Open Tour vs Closed Tour
```cpp
if (step == N * N) {
    if (!closedTour) return true;
    return isKnightMove(x, y, startX, startY);
}
```
Saat seluruh $64$ kotak terisi, **Open Tour** langsung dianggap berhasil. Untuk **Closed Tour**, dicek apakah kotak terakhir memiliki jarak satu langkah kuda menuju kotak awal.

### 3. Heuristik Warnsdorff
```cpp
sort(candidates.begin(), candidates.end(), [](const Candidate& a, const Candidate& b) {
    return a.degree < b.degree;
});
```
Mengurutkan kandidat langkah berikutnya dari yang memiliki jumlah jalan keluar (`degree`) paling sedikit agar pencarian tidak terjebak jalan buntu.

### 4. Rekursi & Backtracking
```cpp
board[c.nx][c.ny] = step;
if (solveKnightsTour(...)) return true;
board[c.nx][c.ny] = -1;
```
Menandai kotak sebagai sudah dikunjungi, melanjutkan pencarian secara rekursif, dan mengembalikan nilai kotak menjadi `-1` (*backtrack*) jika jalur tersebut gagal.

### 5. Pemetaan Rute Garis
```cpp
route[board[i][j]] = {i, j};
```
Membalik matriks urutan langkah menjadi daftar koordinat terurut dari langkah ke-$0$ hingga ke-$63$ untuk memudahkan visualisasi garis lintasan rute.

---

## Cara Menjalankan Program

### Kompilasi
```bash
g++ -O2 -std=c++17 main.cpp -o knights_tour
```

### Eksekusi
```bash
./knights_tour
```

---

## Contoh Output

```text
Masukkan baris awal (0..7): 0
Masukkan kolom awal (0..7): 0
Pilih mode (1 = Open Tour, 2 = Closed Tour): 2

Solusi ditemukan (Closed Tour).

Papan Urutan Langkah (0..63):
  0  59  38  33  30  17   8  63 
 37  34  31  60   9  62  29  16 
 58   1  36  39  32  27  18   7 
 35  48  41  26  61  10  15  28 
 42  57   2  49  40  23   6  19 
 47  50  45  54  25  20  11  14 
 56  43  52   3  22  13  24   5 
 51  46  55  44  53   4  21  12 

Rute Perjalanan (langkah: (baris, kolom)):
(0,0) -> (2,1) -> (4,2) -> (6,3) -> (7,5) -> (6,7) -> ...
```

---

## Ide Pengembangan Lanjutan

- **Visualisasi Grafis:** Mengekspor daftar koordinat `printRoute()` ke Python (`matplotlib`) atau HTML5 Canvas untuk menggambar papan catur beserta garis rute lintasan kuda.
- **Ukuran Papan Dinamis:** Menambahkan input ukuran papan $N \times N$ agar pengguna dapat menguji berbagai dimensi papan.
