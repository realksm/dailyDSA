// A fresh BFS from home for every letter, stopping when its field is reached.
// O(q * n^2): on test 10 each search crosses the whole board, 2e5 searches of 2.5e5 fields.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, sr, sc, q;
    cin >> n >> sr >> sc >> q;
    const int dr[] = {1, 1, -1, -1, 2, 2, -2, -2}, dc[] = {2, -2, 2, -2, 1, -1, 1, -1};
    vector<int> dist(n * n);
    vector<int> bfs(n * n);
    for (int k = 0; k < q; k++) {
        int tr, tc;
        cin >> tr >> tc;
        int goal = (tr - 1) * n + (tc - 1), ans = -1;
        fill(dist.begin(), dist.end(), -1);
        int head = 0, tail = 0;
        bfs[tail++] = (sr - 1) * n + (sc - 1);
        dist[bfs[0]] = 0;
        while (head < tail) {
            int p = bfs[head++];
            if (p == goal) { ans = dist[p]; break; }
            int r = p / n, c = p % n;
            for (int d = 0; d < 8; d++) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr < 0 || nr >= n || nc < 0 || nc >= n || dist[nr * n + nc] >= 0) continue;
                dist[nr * n + nc] = dist[p] + 1;
                bfs[tail++] = nr * n + nc;
            }
        }
        cout << ans << (k + 1 < q ? ' ' : '\n');
    }
}
