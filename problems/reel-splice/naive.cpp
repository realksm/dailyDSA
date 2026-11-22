// Same greedy (join the two shortest reels), but each step finds them with a linear scan.
// O(n^2): about 2e10 comparisons at n = 2e5.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto& x : a) cin >> x;
    long long cost = 0;
    while (a.size() > 1) {
        int m1 = 0, m2 = 1;
        if (a[m2] < a[m1]) swap(m1, m2);
        for (int j = 2; j < (int)a.size(); j++) {
            if (a[j] < a[m1]) { m2 = m1; m1 = j; }
            else if (a[j] < a[m2]) m2 = j;
        }
        long long joined = a[m1] + a[m2];
        cost += joined;
        a[m1] = joined;
        a[m2] = a.back();
        a.pop_back();
    }
    cout << cost << '\n';
}
