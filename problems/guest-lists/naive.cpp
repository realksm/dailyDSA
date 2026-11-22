// For every number on the first list, scan the second list from the start until reaching it.
// O(n * m): on test 10 every scan runs through the whole second list, 4e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<long long> a(n), b(m);
    for (auto& x : a) cin >> x;
    for (auto& x : b) cin >> x;
    int both = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) {
            if (b[j] == a[i]) { both++; break; }
            if (b[j] > a[i]) break;
        }
    }
    cout << both << '\n';
}
