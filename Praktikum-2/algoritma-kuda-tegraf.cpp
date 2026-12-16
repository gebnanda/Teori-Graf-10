#include <iostream>
#include <vector>
#include <algorithm>
#include <iomanip>
#include <string>
#include <sstream>
#include <chrono>
#include <cctype>

#ifdef _WIN32
#include <windows.h>
#endif

using namespace std;

const int N = 8;
const int dx[8] = {2, 1, -1, -2, -2, -1, 1, 2};
const int dy[8] = {1, 2, 2, 1, -1, -2, -2, -1};

const string RESET = "\033[0m";
const string BOLD = "\033[1m";
const string DIM = "\033[2m";
const string RED = "\033[31m";
const string GREEN = "\033[32m";
const string CYAN = "\033[36m";
const string BG_DARK = "\033[48;5;238m";
const string BG_LIGHT = "\033[48;5;244m";
const string BG_START = "\033[42;30;1m";
const string BG_END = "\033[43;30;1m";

long long backtrackCount = 0;

bool inBounds(int x, int y) { return x >= 0 && x < N && y >= 0 && y < N; }

bool knightMove(int x1, int y1, int x2, int y2) {
  for (int i = 0; i < 8; ++i) {
    if (x1 + dx[i] == x2 && y1 + dy[i] == y2) {
      return true;
    }
  }
  return false;
}

int countMoves(const vector<vector<int>> &board, int x, int y) {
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

bool solveTour(vector<vector<int>> &board, int x, int y, int step, int startX,
               int startY, bool closedTour) {
  if (step == N * N) {
    if (!closedTour)
      return true;
    return knightMove(x, y, startX, startY);
  }

  if (closedTour && countMoves(board, startX, startY) == 0)
    return false;

  struct Candidate {
    int nx, ny, degree;
  };
  vector<Candidate> candidates;

  for (int i = 0; i < 8; ++i) {
    int nx = x + dx[i];
    int ny = y + dy[i];
    if (inBounds(nx, ny) && board[nx][ny] == -1) {
      candidates.push_back({nx, ny, countMoves(board, nx, ny)});
    }
  }

  sort(candidates.begin(), candidates.end(),
       [](const Candidate &a, const Candidate &b) {
         return a.degree < b.degree;
       });

  for (const auto &c : candidates) {
    board[c.nx][c.ny] = step;
    if (solveTour(board, c.nx, c.ny, step + 1, startX, startY, closedTour)) {
      return true;
    }
    board[c.nx][c.ny] = -1;
    backtrackCount++;
  }

  return false;
}

string toChess(int x, int y) {
  return string(1, char('a' + y)) + char('0' + (N - x));
}

bool parseSquare(const string &line, int &x, int &y) {
  string s;
  for (char c : line)
    if (!isspace((unsigned char)c) && c != ',')
      s += tolower((unsigned char)c);
  if (s.size() == 2 && s[0] >= 'a' && s[0] < 'a' + N && s[1] >= '1' &&
      s[1] < '1' + N) {
    y = s[0] - 'a';
    x = N - (s[1] - '0');
    return true;
  }
  istringstream in(line);
  char extra;
  if (in >> x >> y && !(in >> extra))
    return inBounds(x, y);
  return false;
}

void printLine(const string &left, const string &mid, const string &right) {
  cout << "     " << left;
  for (int j = 0; j < N; ++j) {
    cout << "────" << (j < N - 1 ? mid : right);
  }
  cout << "\n";
}

void printBoard(const vector<vector<int>> &board, int startX, int startY,
                int endX, int endY) {
  cout << "\n      ";
  for (int j = 0; j < N; ++j)
    cout << "  " << char('a' + j) << "  ";
  cout << "\n";
  printLine("┌", "┬", "┐");
  for (int i = 0; i < N; ++i) {
    cout << "  " << (N - i) << "  │";
    for (int j = 0; j < N; ++j) {
      string bg = ((i + j) % 2 == 0) ? BG_LIGHT : BG_DARK;
      if (i == startX && j == startY)
        bg = BG_START;
      else if (i == endX && j == endY)
        bg = BG_END;
      cout << bg << setw(3) << board[i][j] + 1 << " " << RESET << "│";
    }
    cout << "  " << (N - i) << "\n";
    if (i < N - 1)
      printLine("├", "┼", "┤");
  }
  printLine("└", "┴", "┘");
  cout << "      ";
  for (int j = 0; j < N; ++j)
    cout << "  " << char('a' + j) << "  ";
  cout << "\n\n  " << BG_START << "  " << RESET << " Awal ("
       << toChess(startX, startY) << ")   " << BG_END << "  " << RESET
       << " Akhir (" << toChess(endX, endY) << ")\n";
}

void printRoute(const vector<pair<int, int>> &route) {
  cout << "\n" << BOLD << "Rute Perjalanan:" << RESET << "\n";
  for (int s = 0; s < N * N; ++s) {
    cout << DIM << setw(4) << s + 1 << "." << RESET << " "
         << toChess(route[s].first, route[s].second);
    if ((s + 1) % 8 == 0)
      cout << "\n";
  }
}

void enableTerminal() {
#ifdef _WIN32
  SetConsoleOutputCP(CP_UTF8);
  HANDLE h = GetStdHandle(STD_OUTPUT_HANDLE);
  DWORD mode = 0;
  if (GetConsoleMode(h, &mode))
    SetConsoleMode(h, mode | ENABLE_VIRTUAL_TERMINAL_PROCESSING);
#endif
}

bool readLine(const string &prompt, string &line) {
  cout << prompt;
  return static_cast<bool>(getline(cin, line));
}

int main() {
  enableTerminal();
  cout << BOLD << CYAN << "\n  ♞  THE KNIGHT'S TOUR  —  Papan " << N << "x" << N
       << RESET << "\n";

  while (true) {
    cout << "\n"
         << BOLD << "Menu" << RESET << "\n"
         << "  1. Open Tour   (berakhir di kotak mana saja)\n"
         << "  2. Closed Tour (berakhir di kotak yang dapat kembali ke kotak "
            "awal)\n"
         << "  0. Keluar\n";

    string line;
    int mode = -1;
    while (true) {
      if (!readLine("Pilih menu: ", line))
        return 0;
      if (line == "0" || line == "1" || line == "2") {
        mode = line[0] - '0';
        break;
      }
      cout << RED << "  Pilihan tidak valid, masukkan 0, 1, atau 2." << RESET
           << "\n";
    }
    if (mode == 0)
      break;
    bool closedTour = (mode == 2);

    int startX, startY;
    while (true) {
      if (!readLine("Kotak awal (contoh: a1, e4, atau baris kolom 7 0): ",
                    line))
        return 0;
      if (parseSquare(line, startX, startY))
        break;
      cout << RED
           << "  Kotak tidak valid. Gunakan a1-h8 atau baris & kolom 0-7."
           << RESET << "\n";
    }

    vector<vector<int>> board(N, vector<int>(N, -1));
    board[startX][startY] = 0;
    backtrackCount = 0;

    auto t0 = chrono::steady_clock::now();
    bool found =
        solveTour(board, startX, startY, 1, startX, startY, closedTour);
    double ms =
        chrono::duration<double, milli>(chrono::steady_clock::now() - t0)
            .count();

    string modeName = closedTour ? "Closed Tour" : "Open Tour";
    if (!found) {
      cout << RED << "\nTidak ditemukan solusi " << modeName << " dari "
           << toChess(startX, startY) << "." << RESET << "\n";
      continue;
    }

    vector<pair<int, int>> route(N * N);
    for (int i = 0; i < N; ++i)
      for (int j = 0; j < N; ++j)
        route[board[i][j]] = {i, j};
    int endX = route[N * N - 1].first, endY = route[N * N - 1].second;

    cout << GREEN << BOLD << "\n✔ Solusi ditemukan (" << modeName << ")"
         << RESET << "\n";
    printBoard(board, startX, startY, endX, endY);
    printRoute(route);

    bool returns = knightMove(endX, endY, startX, startY);
    cout << "\n"
         << BOLD << "Statistik:" << RESET << "\n"
         << "  Waktu pencarian : " << fixed << setprecision(3) << ms << " ms\n"
         << "  Backtrack       : " << backtrackCount << " kali\n"
         << "  Kotak dikunjungi: " << N * N << "/" << N * N << "\n"
         << "  Kembali ke awal : " << (returns ? GREEN + "Ya" : DIM + "Tidak")
         << RESET << " (" << toChess(endX, endY) << " → "
         << toChess(startX, startY) << ")\n";
  }

  cout << "Sampai jumpa!\n";
  return 0;
}
