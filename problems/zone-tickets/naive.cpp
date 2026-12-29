// Slow on purpose: sweeps over the whole city, lowering ticket counts from the neighbours until nothing
// changes. A long winding zone needs very many sweeps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int r, c;
    cin >> r >> c;
    vector<string> g(r);
    for (auto& s : g) cin >> s;
    vector<vector<long long>> t(r, vector<long long>(c, LLONG_MAX / 2));
    t[0][0] = 0;
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    for (bool changed = true; changed;) {
        changed = false;
        for (int y = 0; y < r; y++)
            for (int x = 0; x < c; x++)
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                    long long v = t[ny][nx] + (g[ny][nx] != g[y][x]);
                    if (v < t[y][x]) t[y][x] = v, changed = true;
                }
    }
    cout << t[r - 1][c - 1] << '\n';
}
