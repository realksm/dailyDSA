#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, int p, vector<string>& grid) {
    // Whether a move is allowed depends on the square and on the minute, but only on t mod p. So search
    // breadth-first over the states (square, t mod p). Waiting is a move to the same square, allowed
    // everywhere but on a gate. Each state is visited once: O(r * c * p).
    vector<vector<int>> minute(r * c, vector<int>(p, -1));
    queue<pair<int, int>> q;
    for (int y = 0; y < r; y++)
        for (int x = 0; x < c; x++)
            if (grid[y][x] == 'S') minute[y * c + x][0] = 0, q.push({y * c + x, 0});
    const int dy[] = {-1, 1, 0, 0, 0}, dx[] = {0, 0, -1, 1, 0};
    while (!q.empty()) {
        auto [cell, phase] = q.front();
        q.pop();
        if (grid[cell / c][cell % c] == 'E') return minute[cell][phase];
        int then = (phase + 1) % p;
        for (int d = 0; d < 5; d++) {
            int ny = cell / c + dy[d], nx = cell % c + dx[d];
            if (ny < 0 || ny >= r || nx < 0 || nx >= c || grid[ny][nx] == '#') continue;
            bool gate = isdigit(grid[ny][nx]);
            if (gate && (d == 4 || grid[ny][nx] - '0' != then)) continue;
            if (minute[ny * c + nx][then] != -1) continue;
            minute[ny * c + nx][then] = minute[cell][phase] + 1;
            q.push({ny * c + nx, then});
        }
    }
    return -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r;
    cin >> r;
    int c;
    cin >> c;
    int p;
    cin >> p;
    vector<string> grid(r);
    for (auto& _x : grid) cin >> _x;
    cout << solve(r, c, p, grid) << '\n';
}
