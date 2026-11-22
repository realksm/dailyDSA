#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int t, vector<int>& lengths) {
    // The first metre is either one slab across (n - 1 metres left) or the start of two slabs along
    // (n - 2 left), so ways[n] = ways[n - 1] + ways[n - 2]. Fill the table once up to the longest path.
    const int MOD = 1'000'000'007;
    int top = *max_element(lengths.begin(), lengths.end());
    vector<int> ways(top + 1);
    ways[0] = 1;
    ways[1] = 1;
    for (int k = 2; k <= top; k++) ways[k] = (ways[k - 1] + ways[k - 2]) % MOD;
    vector<int> pavings(t);
    for (int k = 0; k < t; k++) pavings[k] = ways[lengths[k]];
    return pavings;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    vector<int> lengths(t);
    for (auto& _x : lengths) cin >> _x;
    auto _res = solve(t, lengths);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
