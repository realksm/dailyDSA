// Try every start l and extend r one step at a time, keeping the running total.
// O(n^2): 2e10 steps at n = 2e5.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    cin >> n >> k;
    vector<long long> s(n);
    for (auto& x : s) cin >> x;
    long long runs = 0;
    for (int l = 0; l < n; l++) {
        long long t = 0;
        for (int r = l; r < n; r++) {
            t += s[r];
            if (t == k) runs++;
        }
    }
    cout << runs << '\n';
}
