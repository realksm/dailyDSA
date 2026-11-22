#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& height) {
    // The best poster is as tall as the lowest building it covers. Keep a stack of buildings with
    // heights rising to the top; when a lower building arrives it is the right boundary of every
    // taller one it pops, and the stack entry below each popped one is its left boundary.
    vector<int> st;
    long long best = 0;
    for (int i = 0; i <= n; i++) {
        long long h = i < n ? height[i] : 0;  // a 0 at the end pops everything
        while (!st.empty() && height[st.back()] >= h) {
            long long top = height[st.back()];
            st.pop_back();
            int left = st.empty() ? -1 : st.back();
            best = max(best, top * (i - left - 1));
        }
        st.push_back(i);
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> height(n);
    for (auto& _x : height) cin >> _x;
    cout << solve(n, height) << '\n';
}
