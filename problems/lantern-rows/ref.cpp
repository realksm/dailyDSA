#include <bits/stdc++.h>
using namespace std;

int solve(int n, int m, int k, vector<int>& lit) {
    // If m spots exist on some day, they still exist on every later day. Binary search the first good
    // day in [1, latest d]; a day is checked with one scan that closes a spot after each k lit lanterns.
    if ((long long)m * k > n) return -1;
    int lo = 1, hi = *max_element(lit.begin(), lit.end());  // hi always works
    while (lo < hi) {
        int day = lo + (hi - lo) / 2;
        long long spots = 0;
        int run = 0;
        for (int x : lit) {
            if (x <= day) {
                if (++run == k) { spots++; run = 0; }
            } else run = 0;
        }
        if (spots >= m) hi = day;
        else lo = day + 1;
    }
    return lo;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    int k;
    cin >> k;
    vector<int> lit(n);
    for (auto& _x : lit) cin >> _x;
    cout << solve(n, m, k, lit) << '\n';
}
