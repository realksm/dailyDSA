// Try every length from the longest coil down to 1 and count pieces each time.
// O(max r * n): on test 10 the answer is 1, so it tries ~1e9 lengths.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long m;
    cin >> n >> m;
    vector<long long> r(n);
    for (auto& x : r) cin >> x;
    long long top = *max_element(r.begin(), r.end());
    for (long long L = top; L >= 1; L--) {
        long long pieces = 0;
        for (long long x : r) pieces += x / L;
        if (pieces >= m) { cout << L << '\n'; return 0; }
    }
    cout << 0 << '\n';
}
