// best[i] = total of weight v_i + the best over all smaller weights v_j < v_i - 1, found by a scan.
// O(D^2) over the D distinct weights: 2e10 steps on test 10 (2e5 distinct weights).
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    map<long long, long long> tot;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        tot[x] += x;
    }
    vector<long long> v, t;
    for (auto [x, s] : tot) { v.push_back(x); t.push_back(s); }
    int d = v.size();
    vector<long long> best(d);
    long long ans = 0;
    for (int i = 0; i < d; i++) {
        long long m = 0;
        for (int j = i - 1; j >= 0; j--)
            if (v[j] < v[i] - 1 && best[j] > m) m = best[j];
        best[i] = t[i] + m;
        ans = max(ans, best[i]);
    }
    cout << ans << '\n';
}
