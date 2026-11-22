// Selection sort of the squares: n passes, each scanning the unsorted rest for its minimum.
// O(n^2), about 2e10 comparisons at n = 2e5, so it must TLE on the max tests.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> s(n);
    for (auto& x : s) { cin >> x; x *= x; }
    for (int i = 0; i < n; i++) {
        int best = i;
        for (int j = i + 1; j < n; j++)
            if (s[j] < s[best]) best = j;
        swap(s[i], s[best]);
    }
    for (int i = 0; i < n; i++) cout << s[i] << (i + 1 < n ? ' ' : '\n');
}
