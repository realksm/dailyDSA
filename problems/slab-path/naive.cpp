// Count pavings by plain recursion on the first slab: across (n - 1 left) or two along (n - 2 left).
// Without remembering results this takes exponential time: hopeless from n ~ 60 on.
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1'000'000'007;

long long ways(int n) {
    if (n <= 1) return 1;
    return (ways(n - 1) + ways(n - 2)) % MOD;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    for (int k = 0; k < t; k++) {
        int n;
        cin >> n;
        cout << ways(n) << (k + 1 < t ? ' ' : '\n');
    }
}
