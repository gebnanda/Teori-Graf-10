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
