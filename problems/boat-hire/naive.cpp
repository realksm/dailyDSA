// Slow on purpose: for every group, counts the groups that are out at the minute it sets off: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> s(n), t(n);
    for (auto& x : s) cin >> x;
    for (auto& x : t) cin >> x;
    long long boats = 0;
    for (int i = 0; i < n; i++) {
        long long out = 0;
        for (int j = 0; j < n; j++)
            if (s[j] <= s[i] && s[i] < s[j] + t[j]) out++;
        boats = max(boats, out);
    }
    cout << boats << '\n';
}
