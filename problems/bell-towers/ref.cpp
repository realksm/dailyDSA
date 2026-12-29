#include <bits/stdc++.h>
using namespace std;

int solve(int n, int k, vector<long long>& a, vector<long long>& d) {
    // One heap entry per bell: its next ring, then its number. The smallest entry is the next ring of all;
    // the same bell goes back in with its following ring: O(n + k log n).
    vector<pair<long long, int>> first(n);
    for (int i = 0; i < n; i++) first[i] = {a[i], i};
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> next(greater<>(), move(first));
    for (int ring = 1; ring < k; ring++) {
        auto [time, bell] = next.top();
        next.pop();
        next.push({time + d[bell], bell});
    }
    return next.top().second + 1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    vector<long long> a(n);
    for (auto& _x : a) cin >> _x;
    vector<long long> d(n);
    for (auto& _x : d) cin >> _x;
    cout << solve(n, k, a, d) << '\n';
}
