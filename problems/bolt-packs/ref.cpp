#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int m, vector<int>& size, vector<long long>& price) {
    // Two tables over the number of bolts: voucher still in hand, and voucher used. The last pack was paid
    // (stay in the same table) or it was the free one (come from "in hand" at no cost): O(n * m).
    const long long INF = LLONG_MAX / 4;
    vector<long long> inHand(n + 1, INF), used(n + 1, INF);
    inHand[0] = 0;
    for (int x = 1; x <= n; x++)
        for (int j = 0; j < m; j++) {
            if (size[j] > x) continue;
            int rest = x - size[j];
            inHand[x] = min(inHand[x], inHand[rest] + price[j]);
            used[x] = min({used[x], used[rest] + price[j], inHand[rest]});
        }
    return used[n] >= INF ? -1 : used[n];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<int> size(m);
    for (auto& _x : size) cin >> _x;
    vector<long long> price(m);
    for (auto& _x : price) cin >> _x;
    cout << solve(n, m, size, price) << '\n';
}
