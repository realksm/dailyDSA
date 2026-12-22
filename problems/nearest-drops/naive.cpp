// Pick the parcels one at a time: k passes, each scanning all n parcels for the nearest one not yet taken.
// O(n * k): with k = n/2 (test 10) that is 2e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    vector<long long> d(n);
    for (auto& v : d) {
        long long x, y;
        cin >> x >> y;
        v = x * x + y * y;
    }
    vector<char> taken(n, 0);
    for (int t = 0; t < k; t++) {
        int best = -1;
        for (int i = 0; i < n; i++)
            if (!taken[i] && (best < 0 || d[i] < d[best])) best = i;
        taken[best] = 1;
        cout << best + 1 << (t + 1 < k ? ' ' : '\n');
    }
}
