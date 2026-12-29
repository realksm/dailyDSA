// Slow on purpose: gives one member a side, then sweeps over all rivalries again and again until no
// new member gets one. A long chain needs ~n sweeps, and so do many small groups.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<pair<int, int>> e(m);
    for (auto& [a, b] : e) scanf("%d %d", &a, &b);
    vector<long long> side(n + 1, -1);
    long long red = 0;
    for (int start = 1; start <= n; start++) {
        if (side[start] != -1) continue;
        long long count[2] = {1, 0};
        side[start] = 0;
        for (bool changed = true; changed;) {
            changed = false;
            for (auto& [a, b] : e) {
                if (side[a] != -1 && side[b] == -1) side[b] = 1 - side[a], count[side[b]]++, changed = true;
                else if (side[b] != -1 && side[a] == -1) side[a] = 1 - side[b], count[side[a]]++, changed = true;
            }
        }
        red += max(count[0], count[1]);
    }
    for (auto& [a, b] : e)
        if (side[a] == side[b]) return puts("-1"), 0;
    printf("%lld\n", red);
}
