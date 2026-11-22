#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int n, int sr, int sc, int q, vector<vector<int>>& target) {
    // Every letter starts from the same home, so one BFS from home gives the fewest rides to every
    // field at once (-1 where it never arrives); each letter is then a lookup. O(n^2 + q).
    const int dr[] = {1, 1, -1, -1, 2, 2, -2, -2}, dc[] = {2, -2, 2, -2, 1, -1, 1, -1};
    vector<int> dist(n * n, -1), bfs;
    bfs.reserve(n * n);
    bfs.push_back((sr - 1) * n + (sc - 1));
    dist[bfs[0]] = 0;
    for (size_t h = 0; h < bfs.size(); h++) {
        int p = bfs[h], r = p / n, c = p % n;
        for (int d = 0; d < 8; d++) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nr >= n || nc < 0 || nc >= n || dist[nr * n + nc] >= 0) continue;
            dist[nr * n + nc] = dist[p] + 1;
            bfs.push_back(nr * n + nc);
        }
    }
    vector<int> rides(q);
    for (int k = 0; k < q; k++) rides[k] = dist[(target[k][0] - 1) * n + (target[k][1] - 1)];
    return rides;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int sr;
    cin >> sr;
    int sc;
    cin >> sc;
    int q;
    cin >> q;
    vector<vector<int>> target(q, vector<int>(2));
    for (auto& _row : target)
        for (auto& _x : _row) cin >> _x;
    auto _res = solve(n, sr, sc, q, target);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
