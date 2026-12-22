#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int n, vector<int>& height) {
    // Go from the back of the line, keeping a stack of spectators with heights falling towards the top.
    // Spectator i sees every shorter one it pops (nothing between them was taller), plus the taller one
    // left on top, if any. Each spectator is pushed and popped once: O(n).
    vector<int> seen(n), st;
    for (int i = n - 1; i >= 0; i--) {
        while (!st.empty() && height[st.back()] < height[i]) { st.pop_back(); seen[i]++; }
        if (!st.empty()) seen[i]++;
        st.push_back(i);
    }
    return seen;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> height(n);
    for (auto& _x : height) cin >> _x;
    auto _res = solve(n, height);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
