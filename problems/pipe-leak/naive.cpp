// Slow on purpose: plays the flood minute by minute and looks at the whole floor every time.
// On a winding corridor that is about 125 000 minutes times 250 000 squares.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int r, c;
    cin >> r >> c;
    vector<string> g(r);
    for (auto& s : g) cin >> s;
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    for (int minute = 0;; minute++) {
        vector<pair<int, int>> wet;
        int dry = 0;
        for (int y = 0; y < r; y++)
            for (int x = 0; x < c; x++) {
                if (g[y][x] != '.') continue;
                dry++;
                for (int d = 0; d < 4; d++) {
                    int ny = y + dy[d], nx = x + dx[d];
                    if (ny >= 0 && ny < r && nx >= 0 && nx < c && g[ny][nx] == 'L') {
                        wet.push_back({y, x});
                        break;
                    }
                }
            }
        if (dry == 0 || wet.empty()) {
            cout << (dry == 0 ? minute : -1) << '\n';
            return 0;
        }
        for (auto [y, x] : wet) g[y][x] = 'L';
    }
}
