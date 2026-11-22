// Build the answer digit by digit: digit t is the smallest digit in the window of positions that
// still leaves enough digits after it (earliest one on ties). O((n - k) * (k + 1)): with
// k = n/2 (test 11) that is 1e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    string s;
    cin >> n >> k >> s;
    int m = n - k, start = 0;
    string res;
    for (int t = 0; t < m; t++) {
        int best = start;
        for (int j = start; j <= k + t; j++)
            if (s[j] < s[best]) best = j;
        res += s[best];
        start = best + 1;
    }
    size_t nz = res.find_first_not_of('0');
    cout << (nz == string::npos ? "0" : res.substr(nz)) << '\n';
}
