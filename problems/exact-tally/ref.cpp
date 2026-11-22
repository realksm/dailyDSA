#include <bits/stdc++.h>
using namespace std;

long long solve(int n, long long k, vector<long long>& score) {
    // A run l..r totals k exactly when P[r] - P[l-1] = k for the prefix totals P. Walk left to right,
    // counting how often each prefix total has appeared; each step adds the count of P[r] - k.
    unordered_map<long long, int> seen;
    seen.reserve(2 * n + 2);
    seen[0] = 1;
    long long prefix = 0, runs = 0;
    for (long long x : score) {
        prefix += x;
        auto it = seen.find(prefix - k);
        if (it != seen.end()) runs += it->second;
        seen[prefix]++;
    }
    return runs;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long k;
    cin >> k;
    vector<long long> score(n);
    for (auto& _x : score) cin >> _x;
    cout << solve(n, k, score) << '\n';
}
