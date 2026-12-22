#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, vector<string>& grid) {
    // Row by row, h[x] = how many 1s stand in column x ending at this row. The best plot whose bottom
    // is this row is the largest rectangle under that histogram: one stack pass per row, O(r * c).
    vector<int> h(c + 1, 0), st;  // h[c] stays 0 and empties the stack
    int best = 0;
    for (int y = 0; y < r; y++) {
        for (int x = 0; x < c; x++) h[x] = grid[y][x] == '1' ? h[x] + 1 : 0;
        st.clear();
        for (int x = 0; x <= c; x++) {
            while (!st.empty() && h[st.back()] >= h[x]) {
                int tall = h[st.back()];
                st.pop_back();
                int left = st.empty() ? -1 : st.back();
                best = max(best, tall * (x - left - 1));
            }
            st.push_back(x);
        }
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r;
    cin >> r;
    int c;
    cin >> c;
    vector<string> grid(r);
    for (auto& _x : grid) cin >> _x;
    cout << solve(r, c, grid) << '\n';
}
