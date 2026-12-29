#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, vector<string>& grid) {
    // One breadth-first search that starts from every leak at minute 0. Rooms leave the queue in order
    // of time, so the first minute written for a room is the earliest: O(r * c).
    vector<int> minute(r * c, -1);
    queue<int> q;
    int dry = 0, last = 0;
    for (int y = 0; y < r; y++)
        for (int x = 0; x < c; x++) {
            if (grid[y][x] == 'L') minute[y * c + x] = 0, q.push(y * c + x);
            if (grid[y][x] == '.') dry++;
        }
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    while (!q.empty()) {
        int cell = q.front();
        q.pop();
        last = minute[cell];
        for (int d = 0; d < 4; d++) {
            int ny = cell / c + dy[d], nx = cell % c + dx[d];
            if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
            if (grid[ny][nx] == '#' || minute[ny * c + nx] != -1) continue;
            minute[ny * c + nx] = minute[cell] + 1;
            dry--;
            q.push(ny * c + nx);
        }
    }
    return dry == 0 ? last : -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r;
    cin >> r;
    int c;
    cin >> c;
    vector<string> grid(r);
    for (auto& _x : grid) cin >> _x;
    cout << solve(r, c, grid) << '\n';
}
