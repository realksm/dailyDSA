// Every section [l, r] with a running minimum and running sum. O(n^2): 2e10 steps at n = 2e5.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> v(n);
    for (auto& x : v) cin >> x;
    long long best = 0;
    for (int l = 0; l < n; l++) {
        long long m = v[l], s = 0;
        for (int r = l; r < n; r++) {
            if (v[r] < m) m = v[r];
            s += v[r];
            if (m * s > best) best = m * s;
        }
    }
    cout << best << '\n';
}
