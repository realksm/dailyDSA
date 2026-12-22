#include <bits/stdc++.h>
using namespace std;

long long solve(int n, long long m, vector<long long>& rope) {
    // Longer pieces never give more pieces, so "at least m pieces" is true up to some L and false after.
    // Binary search that last true L in [1, longest coil], counting pieces in O(n) per guess.
    long long lo = 0, hi = *max_element(rope.begin(), rope.end());  // lo: works (0 = nothing yet)
    while (lo < hi) {
        long long L = lo + (hi - lo + 1) / 2;
        long long pieces = 0;
        for (long long x : rope) pieces += x / L;
        if (pieces >= m) lo = L;
        else hi = L - 1;
    }
    return lo;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long m;
    cin >> m;
    vector<long long> rope(n);
    for (auto& _x : rope) cin >> _x;
    cout << solve(n, m, rope) << '\n';
}
