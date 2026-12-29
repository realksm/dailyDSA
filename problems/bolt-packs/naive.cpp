// Slow on purpose: adds one kind of pack at a time and tries every number of packs of that kind for every
// amount: O(n^2) for a pack of one bolt.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> s(m), t(m);
    for (auto& x : s) cin >> x;
    for (auto& x : t) cin >> x;
    const long long INF = LLONG_MAX / 4;
    vector<long long> inHand(n + 1, INF), used(n + 1, INF);
    inHand[0] = 0;
    for (int j = 0; j < m; j++) {
        vector<long long> nextHand = inHand, nextUsed = used;
        for (int x = 1; x <= n; x++)
            for (long long c = 1; c * s[j] <= x; c++) {
                long long rest = x - c * s[j];
                if (inHand[rest] < INF) {
                    nextHand[x] = min(nextHand[x], inHand[rest] + c * t[j]);
                    nextUsed[x] = min(nextUsed[x], inHand[rest] + (c - 1) * t[j]);
                }
                if (used[rest] < INF) nextUsed[x] = min(nextUsed[x], used[rest] + c * t[j]);
            }
        inHand = nextHand;
        used = nextUsed;
    }
    cout << (used[n] >= INF ? -1 : used[n]) << '\n';
}
