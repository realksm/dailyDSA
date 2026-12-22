#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& voice) {
    // With singer i as the quietest voice, the section should be as wide as possible: everything
    // between the nearest quieter singers on both sides (all voices are positive). A stack finds both
    // boundaries in one pass; prefix sums give each section's total in O(1).
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + voice[i];
    vector<int> st;
    long long best = 0;
    for (int j = 0; j <= n; j++) {
        while (!st.empty() && (j == n || voice[st.back()] >= voice[j])) {
            int i = st.back();
            st.pop_back();
            int left = st.empty() ? -1 : st.back();
            best = max(best, voice[i] * (pre[j] - pre[left + 1]));
        }
        st.push_back(j);
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> voice(n);
    for (auto& _x : voice) cin >> _x;
    cout << solve(n, voice) << '\n';
}
