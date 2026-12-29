// Slow on purpose: for each of the k menus, looks at the next main of every starter: O(n * k).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m, k;
    cin >> n >> m >> k;
    vector<long long> a(n), b(m);
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;
    sort(b.begin(), b.end());
    vector<int> next(n, 0);  // the cheapest main not yet served with each starter
    long long total = 0;
    for (int menu = 0; menu < k; menu++) {
        int best = -1;
        for (int i = 0; i < n; i++)
            if (next[i] < m && (best < 0 || a[i] + b[next[i]] < a[best] + b[next[best]])) best = i;
        total += a[best] + b[next[best]++];
    }
    cout << total << '\n';
}
