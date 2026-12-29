#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& c) {
    // Every house is served exactly when a well is never more than 3 houses after the one before it.
    // House 2 needs a well at house 1, 2 or 3. Fix which one, and the circle becomes a line that starts
    // and ends at that well: three linear runs, O(n).
    const long long INF = LLONG_MAX / 4;
    long long best = INF;
    for (int first = 0; first < 3; first++) {
        long long a = INF, b = INF, last = 0;  // cheapest with the newest well 3, 2, 1 houses back
        for (int j = 1; j <= n; j++) {
            long long cost = min({a, b, last}) + c[(first + j) % n];
            a = b, b = last, last = cost;
        }
        best = min(best, last);  // j = n is the first well again, paid once
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> c(n);
    for (auto& _x : c) cin >> _x;
    cout << solve(n, c) << '\n';
}
