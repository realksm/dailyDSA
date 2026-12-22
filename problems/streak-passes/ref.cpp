#include <bits/stdc++.h>
using namespace std;

int solve(int n, int k, string days) {
    // Keep a window with at most k bad days: add the next day, and while it holds k + 1 bad days,
    // drop days from the left. The longest window seen is the answer. O(n).
    int bad = 0, best = 0, l = 0;
    for (int r = 0; r < n; r++) {
        if (days[r] == 'B') bad++;
        while (bad > k)
            if (days[l++] == 'B') bad--;
        best = max(best, r - l + 1);
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    string days;
    cin >> days;
    cout << solve(n, k, days) << '\n';
}
