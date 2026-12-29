// Slow on purpose: looks through all bells for the next ring, k times: O(n * k).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> next(n), d(n);
    for (auto& x : next) cin >> x;
    for (auto& x : d) cin >> x;
    int bell = 0;
    for (int ring = 0; ring < k; ring++) {
        bell = 0;
        for (int i = 1; i < n; i++)
            if (next[i] < next[bell]) bell = i;
        next[bell] += d[bell];
    }
    cout << bell + 1 << '\n';
}
