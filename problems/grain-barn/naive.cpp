// Slow on purpose: for every day of a sale, tries every earlier day of buying: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> p(n + 1);
    for (int i = 1; i <= n; i++) cin >> p[i];
    vector<long long> best(n + 1, 0);  // best[i]: largest profit with every sale by day i
    for (int sell = 1; sell <= n; sell++) {
        best[sell] = best[sell - 1];
        for (int buy = 1; buy < sell; buy++) {
            int ready = buy - k - 1;  // the sale before this one was on that day at the latest
            long long before = ready > 0 ? best[ready] : 0;
            if (before + p[sell] - p[buy] > best[sell]) best[sell] = before + p[sell] - p[buy];
        }
    }
    cout << best[n] << '\n';
}
