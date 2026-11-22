// For every day, walk back one day at a time while the price is at most today's.
// O(n^2): with rising prices (test 9) every walk goes back to day 1, 2e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> p(n);
    for (auto& x : p) cin >> x;
    for (int i = 0; i < n; i++) {
        int j = i;
        while (j > 0 && p[j - 1] <= p[i]) j--;
        cout << i - j + 1 << (i + 1 < n ? ' ' : '\n');
    }
}
