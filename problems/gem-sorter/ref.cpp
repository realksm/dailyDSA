#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& weight) {
    // Sort and group equal weights. Walking the distinct weights upwards, keep the best total with the
    // previous weight taken (take) and not taken (skip). A weight next to the previous one (+1) can only
    // follow skip; after a bigger gap it can follow either. O(n log n).
    sort(weight.begin(), weight.end());
    long long take = 0, skip = 0, prev = -2;
    for (int i = 0; i < n;) {
        long long w = weight[i], group = 0;
        while (i < n && weight[i] == w) group += weight[i++];
        long long best = max(take, skip);
        take = (w == prev + 1 ? skip : best) + group;
        skip = best;
        prev = w;
    }
    return max(take, skip);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> weight(n);
    for (auto& _x : weight) cin >> _x;
    cout << solve(n, weight) << '\n';
}
