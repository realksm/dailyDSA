#include <bits/stdc++.h>
using namespace std;

int solve(int n, int k, string s) {
    // ways[i]: readings of the first i digits. Every ticket number that starts there passes them on to the
    // place where it ends. A number has at most 10 digits: O(10 * n).
    const int MOD = 1'000'000'007;
    vector<int> ways(n + 1, 0);
    ways[0] = 1;
    for (int start = 0; start < n; start++) {
        if (s[start] == '0' || ways[start] == 0) continue;
        long long value = 0;
        for (int end = start; end < n; end++) {
            value = value * 10 + (s[end] - '0');
            if (value > k) break;
            ways[end + 1] = (ways[end + 1] + ways[start]) % MOD;
        }
    }
    return ways[n];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    string s;
    cin >> s;
    cout << solve(n, k, s) << '\n';
}
