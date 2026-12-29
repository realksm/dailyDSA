// Slow on purpose: fills the table from the far end and repeats until nothing changes. The right prices
// move forward only two sections per sweep, so it needs about n / 2 sweeps of n steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> p(n + 1);
    for (int i = 1; i <= n; i++) cin >> p[i];
    const long long INF = LLONG_MAX / 4;
    vector<long long> cost(n + 1, INF);
    cost[0] = 0;
    for (bool changed = true; changed;) {
        changed = false;
        for (int i = n; i >= 1; i--) {
            long long c = cost[i - 1] + p[i];
            if (i >= 2) c = min(c, cost[i - 2] + max(p[i - 1], p[i]) + k);
            if (c < cost[i]) cost[i] = c, changed = true;
        }
    }
    cout << cost[n] << '\n';
}
