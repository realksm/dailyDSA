#include <bits/stdc++.h>
using namespace std;

int solve(int n, long long target, vector<long long>& raised) {
    // Grow the window to the right; whenever its total reaches T, record its length and drop days
    // from the left while it still does. Every amount is positive, so each day enters and leaves once.
    long long sum = 0;
    int best = 0, l = 0;
    for (int r = 0; r < n; r++) {
        sum += raised[r];
        while (sum >= target) {
            if (best == 0 || r - l + 1 < best) best = r - l + 1;
            sum -= raised[l++];
        }
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    long long target;
    cin >> target;
    vector<long long> raised(n);
    for (auto& _x : raised) cin >> _x;
    cout << solve(n, target, raised) << '\n';
}
