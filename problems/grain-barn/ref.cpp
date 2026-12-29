#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int k, vector<long long>& p) {
    // done[i]: best profit with the barn empty after day i. hold: best balance with a load in the barn.
    // Buying on day i needs every sale by day i - k - 1, so it starts from done[i - k - 1]: O(n).
    vector<long long> done(n + 1, 0);
    long long hold = LLONG_MIN / 4;
    for (int i = 1; i <= n; i++) {
        done[i] = max(done[i - 1], hold + p[i - 1]);
        long long before = i - k - 1 > 0 ? done[i - k - 1] : 0;
        hold = max(hold, before - p[i - 1]);
    }
    return done[n];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    vector<long long> p(n);
    for (auto& _x : p) cin >> _x;
    cout << solve(n, k, p) << '\n';
}
