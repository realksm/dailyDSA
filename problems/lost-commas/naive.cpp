// Slow on purpose: for every end it tries every start, even when the number is far too long: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    long long k;
    string s;
    cin >> n >> k >> s;
    const long long MOD = 1'000'000'007, TOO_BIG = 1'000'000'000'000LL;
    vector<long long> ways(n + 1, 0);
    ways[0] = 1;
    for (int end = 1; end <= n; end++) {
        long long value = 0, place = 1;
        for (int start = end - 1; start >= 0; start--) {
            value = min(TOO_BIG, value + (s[start] - '0') * place);
            place = min(TOO_BIG, place * 10);
            if (s[start] != '0' && value <= k) ways[end] = (ways[end] + ways[start]) % MOD;
        }
    }
    cout << ways[n] << '\n';
}
