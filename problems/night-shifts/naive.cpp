// Slow on purpose: for every night off, looks at every earlier night off, not just the last three: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> p(n + 2, 0);
    for (int i = 1; i <= n; i++) cin >> p[i];
    // Nights 0 and n + 1 count as nights off.
    vector<long long> best(n + 2, 0);
    for (int i = 1; i <= n + 1; i++) {
        long long between = 0;
        for (int j = i - 1; j >= 0; j--) {
            int worked = i - j - 1;
            if (worked <= 2 && best[j] + between > best[i]) best[i] = best[j] + between;
            between += p[j];
        }
    }
    cout << best[n + 1] << '\n';
}
