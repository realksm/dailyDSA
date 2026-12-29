// Slow on purpose: looks through all tanks for the fullest one, every minute: O(n * m).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    for (int minute = 0; minute < m; minute++) {
        int fullest = 0;
        for (int i = 1; i < n; i++)
            if (a[i] > a[fullest]) fullest = i;
        a[fullest] /= 2;
    }
    cout << accumulate(a.begin(), a.end(), 0LL) << '\n';
}
