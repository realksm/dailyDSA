// Slow on purpose: starts a full trip round the lake from a well at every house, not just three: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> c(n);
    for (auto& x : c) cin >> x;
    const long long INF = LLONG_MAX / 4;
    long long best = INF;
    for (int first = 0; first < n; first++) {
        // cost[j]: cheapest wells after `first`, the last one j houses further on
        vector<long long> cost(n + 1, INF);
        cost[0] = 0;
        for (int j = 1; j <= n; j++) {
            long long before = cost[j - 1];
            if (j >= 2) before = min(before, cost[j - 2]);
            if (j >= 3) before = min(before, cost[j - 3]);
            cost[j] = before + c[(first + j) % n];
        }
        best = min(best, cost[n]);
    }
    cout << best << '\n';
}
