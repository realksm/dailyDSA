// From every start day, add days until the total reaches T. O(n^2): on test 11 nothing ever
// reaches T, so every start runs to the end, 2e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long t;
    cin >> n >> t;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    int best = 0;
    for (int s = 0; s < n; s++) {
        long long sum = 0;
        for (int e = s; e < n; e++) {
            sum += a[e];
            if (sum >= t) {
                if (best == 0 || e - s + 1 < best) best = e - s + 1;
                break;
            }
        }
    }
    cout << best << '\n';
}
