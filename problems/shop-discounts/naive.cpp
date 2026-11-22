// For every item, scan to the right for the first item priced at most its own.
// O(n^2): with rising prices (test 10) every scan runs to the end, 2e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> p(n);
    for (auto& x : p) cin >> x;
    long long total = 0;
    for (int i = 0; i < n; i++) {
        long long off = 0;
        for (int j = i + 1; j < n; j++)
            if (p[j] <= p[i]) { off = p[j]; break; }
        total += p[i] - off;
    }
    cout << total << '\n';
}
