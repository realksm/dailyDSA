// Try the distinct days in increasing order and count spots on each with a scan.
// O(n * distinct days): on test 10 all 2e5 days are distinct and the answer is the last one.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, k;
    cin >> n >> m >> k;
    vector<long long> d(n);
    for (auto& x : d) cin >> x;
    vector<long long> days(d);
    sort(days.begin(), days.end());
    days.erase(unique(days.begin(), days.end()), days.end());
    for (long long day : days) {
        long long spots = 0, run = 0;
        for (int i = 0; i < n; i++) {
            if (d[i] <= day) {
                if (++run == k) { spots++; run = 0; }
            } else run = 0;
        }
        if (spots >= m) { cout << day << '\n'; return 0; }
    }
    cout << -1 << '\n';
}
