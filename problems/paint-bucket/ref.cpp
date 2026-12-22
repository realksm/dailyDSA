#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, int sr, int sc, vector<string>& grid) {
    // Flood fill with BFS from the clicked cell: visit each same-coloured neighbour once and count
    // the cells taken off the queue. O(r * c).
    char col = grid[sr - 1][sc - 1];
    vector<vector<char>> seen(r, vector<char>(c, 0));
    vector<pair<int, int>> q = {{sr - 1, sc - 1}};
    seen[sr - 1][sc - 1] = 1;
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    for (size_t h = 0; h < q.size(); h++) {
        auto [y, x] = q[h];
        for (int d = 0; d < 4; d++) {
            int ny = y + dy[d], nx = x + dx[d];
            if (ny < 0 || ny >= r || nx < 0 || nx >= c || seen[ny][nx] || grid[ny][nx] != col) continue;
            seen[ny][nx] = 1;
            q.push_back({ny, nx});
        }
    }
    return (int)q.size();
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r;
    cin >> r;
    int c;
    cin >> c;
    int sr;
    cin >> sr;
    int sc;
    cin >> sc;
    vector<string> grid(r);
    for (auto& _x : grid) cin >> _x;
    cout << solve(r, c, sr, sc, grid) << '\n';
}
