#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int k, vector<long long>& p) {
    // cost[i]: least price for the first i sections. The last one was paid alone, or on a joint ticket with
    // the one before it, so two earlier values are enough: O(n).
    vector<long long> cost(n + 1);
    cost[0] = 0;
    cost[1] = p[0];
    for (int i = 2; i <= n; i++) {
        long long alone = cost[i - 1] + p[i - 1];
        long long joint = cost[i - 2] + max(p[i - 2], p[i - 1]) + k;
        cost[i] = min(alone, joint);
    }
    return cost[n];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    vector<long long> p(n);
    for (auto& _x : p) cin >> _x;
    cout << solve(n, k, p) << '\n';
}
