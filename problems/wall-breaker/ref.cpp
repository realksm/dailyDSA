#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, int k, vector<string>& grid) {
    // Breadth-first search over (square, walls broken). Visits come in order of steps, so a visit only
    // helps if it has broken fewer walls than every earlier visit to the square: O(r * c * k).
    vector<int> least(r * c, k + 1);  // fewest walls broken on any visit so far
    queue<array<int, 3>> q;           // square, walls broken, steps
    least[0] = 0;
    q.push({0, 0, 0});
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    while (!q.empty()) {
        auto [cell, broken, steps] = q.front();
        q.pop();
        if (cell == r * c - 1) return steps;
        for (int d = 0; d < 4; d++) {
            int ny = cell / c + dy[d], nx = cell % c + dx[d];
            if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
            int next = ny * c + nx, walls = broken + (grid[ny][nx] == '#');
            if (walls >= least[next]) continue;  // also stops at walls = k + 1
            least[next] = walls;
            q.push({next, walls, steps + 1});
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
    int k;
    cin >> k;
    vector<string> grid(r);
    for (auto& _x : grid) cin >> _x;
    cout << solve(r, c, k, grid) << '\n';
}
