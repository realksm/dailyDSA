// Every stretch [l, r] with a running minimum. O(n^2): 2e10 steps at n = 2e5.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    const long long MOD = 1'000'000'007;
    long long total = 0;
    for (int l = 0; l < n; l++) {
        long long m = a[l];
        for (int r = l; r < n; r++) {
            if (a[r] < m) m = a[r];
            total += m;
            if (total >= MOD) total %= MOD;
        }
    }
    cout << total % MOD << '\n';
}
