// For every day, add up the days before it and the days after it from scratch.
// O(n^2): with no balance day (test 10) that is 4e10 additions.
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
        long long before = 0, after = 0;
        for (int j = 0; j < i; j++) before += p[j];
        for (int j = i + 1; j < n; j++) after += p[j];
        if (before == after) { cout << i + 1 << '\n'; return 0; }
    }
    cout << -1 << '\n';
}
