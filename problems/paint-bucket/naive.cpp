// Relaxation: mark the clicked cell, then sweep the whole grid row by row, marking every unmarked
// same-coloured cell next to a marked one, until a sweep changes nothing. Along a winding path
// (tests 11, 14) each sweep only creeps one cell up or left: ~1e5 sweeps of 2.5e5 cells.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c, sr, sc;
    cin >> r >> c >> sr >> sc;
    vector<string> g(r);
    for (auto& row : g) cin >> row;
    char col = g[sr - 1][sc - 1];
    vector<vector<char>> mark(r, vector<char>(c, 0));
    mark[sr - 1][sc - 1] = 1;
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    bool changed = true;
    while (changed) {
        changed = false;
        for (int y = 0; y < r; y++)
            for (int x = 0; x < c; x++) {
                if (mark[y][x] || g[y][x] != col) continue;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny >= 0 && ny < r && nx >= 0 && nx < c && mark[ny][nx]) {
                        mark[y][x] = 1;
                        changed = true;
                        break;
                    }
                }
            }
    }
    long long cells = 0;
    for (auto& row : mark) for (char m : row) cells += m;
    cout << cells << '\n';
}
