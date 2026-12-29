#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int m, int k, vector<long long>& a, vector<long long>& b) {
    // With sorted mains, the menus of one starter are a list from cheap to dear. The heap holds the next menu
    // of each starter; taking one out brings in the following one: O((n + m + k) log).
    sort(b.begin(), b.end());
    using Menu = tuple<long long, int, int>;  // price, starter, main
    priority_queue<Menu, vector<Menu>, greater<>> next;
    for (int i = 0; i < n; i++) next.push({a[i] + b[0], i, 0});
    long long total = 0;
    while (k--) {
        auto [cost, i, j] = next.top();
        next.pop();
        total += cost;
        if (j + 1 < m) next.push({a[i] + b[j + 1], i, j + 1});
    }
    return total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    int k;
    cin >> k;
    vector<long long> a(n);
    for (auto& _x : a) cin >> _x;
    vector<long long> b(m);
    for (auto& _x : b) cin >> _x;
    cout << solve(n, m, k, a, b) << '\n';
}
