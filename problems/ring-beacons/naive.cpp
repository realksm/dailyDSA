// For every beacon, walk clockwise up to n - 1 steps looking for a taller one.
// O(n^2): with all heights equal (test 10) every walk goes all the way round, 4e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> h(n);
    for (auto& x : h) cin >> x;
    for (int i = 0; i < n; i++) {
        int ans = -1;
        for (int s = 1, j = i + 1 == n ? 0 : i + 1; s < n; s++, j = j + 1 == n ? 0 : j + 1)
            if (h[j] > h[i]) { ans = s; break; }
        cout << ans << (i + 1 < n ? ' ' : '\n');
    }
}
