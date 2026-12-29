// Slow on purpose: goes through all roads again and again until no town can be reached earlier. A long
// chain of towns needs about n rounds of m roads.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; i++) cin >> w[i];
    vector<array<long long, 3>> road(m);
    for (auto& [x, y, t] : road) cin >> x >> y >> t;
    const long long INF = LLONG_MAX / 4;
    vector<long long> reach(n + 1, INF);
    reach[1] = 0;
    auto leave = [&](int town) { return (reach[town] + w[town] - 1) / w[town] * w[town]; };
    for (bool changed = true; changed;) {
        changed = false;
        for (auto& [x, y, t] : road) {
            if (reach[x] < INF && leave(x) + t < reach[y]) reach[y] = leave(x) + t, changed = true;
            if (reach[y] < INF && leave(y) + t < reach[x]) reach[x] = leave(y) + t, changed = true;
        }
    }
    cout << (reach[n] == INF ? -1 : reach[n]) << '\n';
}
