#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& rating) {
    // Segment i is the minimum of L * R stretches: L left ends back to the previous strictly smaller
    // rating, R right ends up to the next smaller-or-equal one (ties counted on one side only).
    // Both come from one stack pass: popping i at j means j is i's next smaller-or-equal.
    const long long MOD = 1'000'000'007;
    vector<int> st;
    long long total = 0;
    for (int j = 0; j <= n; j++) {
        while (!st.empty() && (j == n || rating[st.back()] >= rating[j])) {
            int i = st.back();
            st.pop_back();
            long long L = i - (st.empty() ? -1 : st.back()), R = j - i;
            total = (total + rating[i] % MOD * (L * R % MOD)) % MOD;
        }
        st.push_back(j);
    }
    return total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> rating(n);
    for (auto& _x : rating) cin >> _x;
    cout << solve(n, rating) << '\n';
}
