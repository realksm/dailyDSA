// Turn each row into column heights of 1s, then for every left end spread right with a running
// minimum height. O(r * c^2): on the 2 x 250000 grid (test 11) that is ~6e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r, c;
    cin >> r >> c;
    vector<string> g(r);
    for (auto& row : g) cin >> row;
    vector<long long> h(c, 0);
    long long best = 0;
    for (int y = 0; y < r; y++) {
        for (int x = 0; x < c; x++) h[x] = g[y][x] == '1' ? h[x] + 1 : 0;
        for (int l = 0; l < c; l++) {
            long long m = h[l];
            for (int x = l; x < c && m > 0; x++) {
                if (h[x] < m) m = h[x];
                best = max(best, m * (x - l + 1));
            }
        }
    }
    cout << best << '\n';
}
