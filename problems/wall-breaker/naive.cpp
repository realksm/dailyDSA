// Slow on purpose: keeps the steps for every (walls broken, square) and sweeps over all of them until
// nothing changes. A winding corridor needs thousands of sweeps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int r, c, k;
    cin >> r >> c >> k;
    vector<string> g(r);
    for (auto& s : g) cin >> s;
    const long long INF = LLONG_MAX / 2;
    vector<vector<vector<long long>>> t(k + 1, vector<vector<long long>>(r, vector<long long>(c, INF)));
    t[0][0][0] = 0;
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    for (bool changed = true; changed;) {
        changed = false;
        for (int b = 0; b <= k; b++)
            for (int y = 0; y < r; y++)
                for (int x = 0; x < c; x++) {
                    int from = b - (g[y][x] == '#');
                    if (from < 0) continue;
                    for (int d = 0; d < 4; d++) {
                        int ny = y + dy[d], nx = x + dx[d];
                        if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                        if (t[from][ny][nx] + 1 < t[b][y][x]) t[b][y][x] = t[from][ny][nx] + 1, changed = true;
                    }
                }
    }
    long long best = INF;
    for (int b = 0; b <= k; b++) best = min(best, t[b][r - 1][c - 1]);
    cout << (best == INF ? -1 : best) << '\n';
}
