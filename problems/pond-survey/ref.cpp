#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int r, int c, vector<string>& grid) {
    // Every unvisited water square starts a new pond; a stack then visits the whole pond. Squares are
    // marked when they are pushed, so each one is handled once: O(r * c).
    vector<vector<char>> seen(r, vector<char>(c, 0));
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    int ponds = 0, biggest = 0;
    for (int sy = 0; sy < r; sy++)
        for (int sx = 0; sx < c; sx++) {
            if (grid[sy][sx] != '~' || seen[sy][sx]) continue;
            ponds++;
            int size = 0;
            vector<pair<int, int>> todo = {{sy, sx}};
            seen[sy][sx] = 1;
            while (!todo.empty()) {
                auto [y, x] = todo.back();
                todo.pop_back();
                size++;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                    if (grid[ny][nx] != '~' || seen[ny][nx]) continue;
                    seen[ny][nx] = 1;
                    todo.push_back({ny, nx});
                }
            }
            biggest = max(biggest, size);
        }
    return {ponds, biggest};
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
    auto _res = solve(r, c, grid);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
