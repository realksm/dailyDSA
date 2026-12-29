// Slow on purpose: the longest line ending at each person, looking back at everyone before them: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> h(n), line(n, 1);
    for (auto& x : h) cin >> x;
    long long keep = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++)
            if (h[j] <= h[i] && line[j] + 1 > line[i]) line[i] = line[j] + 1;
        keep = max(keep, line[i]);
    }
    cout << n - keep << '\n';
}
