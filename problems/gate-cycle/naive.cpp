// Slow on purpose: keeps the earliest minute for every (square, phase) and sweeps over all of them until
// nothing changes. A winding corridor needs thousands of sweeps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int r, c, p;
    cin >> r >> c >> p;
    vector<string> g(r);
    for (auto& s : g) cin >> s;
    const long long INF = LLONG_MAX / 2;
    vector<vector<vector<long long>>> t(p, vector<vector<long long>>(r, vector<long long>(c, INF)));
    int ey = 0, ex = 0;
    for (int y = 0; y < r; y++)
        for (int x = 0; x < c; x++) {
            if (g[y][x] == 'S') t[0][y][x] = 0;
            if (g[y][x] == 'E') ey = y, ex = x;
        }
    const int dy[] = {-1, 1, 0, 0, 0}, dx[] = {0, 0, -1, 1, 0};
    for (bool changed = true; changed;) {
        changed = false;
        for (int now = 0; now < p; now++)
            for (int y = 0; y < r; y++)
                for (int x = 0; x < c; x++) {
                    if (g[y][x] == '#') continue;
                    bool gate = isdigit(g[y][x]);
                    if (gate && g[y][x] - '0' != now) continue;
                    int before = (now + p - 1) % p;
                    for (int d = 0; d < (gate ? 4 : 5); d++) {
                        int ny = y + dy[d], nx = x + dx[d];
                        if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                        if (t[before][ny][nx] + 1 < t[now][y][x]) t[now][y][x] = t[before][ny][nx] + 1, changed = true;
                    }
                }
    }
    long long best = INF;
    for (int now = 0; now < p; now++) best = min(best, t[now][ey][ex]);
    cout << (best == INF ? -1 : best) << '\n';
}
