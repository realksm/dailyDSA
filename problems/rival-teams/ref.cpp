#include <bits/stdc++.h>
using namespace std;

int solve(int n, int m, vector<vector<int>>& pairs) {
    // Inside a connected group, one member's team decides everyone else's: rivals alternate. A search
    // gives each member a side (0 or 1); two rivals on the same side make the split impossible. The
    // groups are independent, so Red takes the bigger side of each: O(n + m).
    vector<vector<int>> rivals(n + 1);
    for (auto& p : pairs) {
        rivals[p[0]].push_back(p[1]);
        rivals[p[1]].push_back(p[0]);
    }
    vector<int> side(n + 1, -1);
    int red = 0;
    for (int start = 1; start <= n; start++) {
        if (side[start] != -1) continue;
        int count[2] = {0, 0};
        queue<int> q;
        q.push(start);
        side[start] = 0;
        while (!q.empty()) {
            int v = q.front();
            q.pop();
            count[side[v]]++;
            for (int u : rivals[v]) {
                if (side[u] == side[v]) return -1;
                if (side[u] == -1) side[u] = 1 - side[v], q.push(u);
            }
        }
        red += max(count[0], count[1]);
    }
    return red;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<vector<int>> pairs(m, vector<int>(2));
    for (auto& _row : pairs)
        for (auto& _x : _row) cin >> _x;
    cout << solve(n, m, pairs) << '\n';
}
