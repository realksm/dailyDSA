// Slow on purpose: every water square starts with its own label, and full sweeps over the map copy the
// smaller label between neighbours until nothing changes. A long winding pond needs very many sweeps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int r, c;
    cin >> r >> c;
    vector<string> g(r);
    for (auto& s : g) cin >> s;
    vector<vector<long long>> label(r, vector<long long>(c, -1));
    for (int y = 0; y < r; y++)
        for (int x = 0; x < c; x++)
            if (g[y][x] == '~') label[y][x] = (long long)y * c + x;
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    for (bool changed = true; changed;) {
        changed = false;
        for (int y = 0; y < r; y++)
            for (int x = 0; x < c; x++) {
                if (label[y][x] < 0) continue;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny < 0 || ny >= r || nx < 0 || nx >= c || label[ny][nx] < 0) continue;
                    if (label[ny][nx] < label[y][x]) label[y][x] = label[ny][nx], changed = true;
                }
            }
    }
    map<long long, int> size;
    int biggest = 0;
    for (auto& row : label)
        for (long long l : row)
            if (l >= 0) biggest = max(biggest, ++size[l]);
    cout << size.size() << ' ' << biggest << '\n';
}
