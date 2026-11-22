// For every spectator, scan down the line keeping the tallest one in between; stop at someone taller.
// O(n^2): with falling heights (test 9) nobody taller ever comes, so every scan runs to the end.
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
        int seen = 0;
        long long between = 0;
        for (int j = i + 1; j < n; j++) {
            if (between < min(h[i], h[j])) seen++;
            if (h[j] > h[i]) break;
            between = max(between, h[j]);
        }
        cout << seen << (i + 1 < n ? ' ' : '\n');
    }
}
