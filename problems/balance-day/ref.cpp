#include <bits/stdc++.h>
using namespace std;

int solve(int n, vector<long long>& profit) {
    // Total everything once. Walking left to right with a running total `before`, the days after
    // day i add up to total - before - p[i], so each day is checked in O(1).
    long long total = 0, before = 0;
    for (long long x : profit) total += x;
    for (int i = 0; i < n; i++) {
        if (before == total - before - profit[i]) return i + 1;
        before += profit[i];
    }
    return -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> profit(n);
    for (auto& _x : profit) cin >> _x;
    cout << solve(n, profit) << '\n';
}
