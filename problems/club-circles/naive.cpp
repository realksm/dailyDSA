// Slow on purpose: every student starts with their own label, and sweeps over the whole list of
// friendships copy the smaller label across until nothing changes. A long chain needs ~n sweeps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<pair<int, int>> e(m);
    for (auto& [a, b] : e) scanf("%d %d", &a, &b);
    vector<long long> label(n + 1);
    iota(label.begin(), label.end(), 0LL);
    for (bool changed = true; changed;) {
        changed = false;
        for (auto& [a, b] : e) {
            if (label[a] < label[b]) label[b] = label[a], changed = true;
            else if (label[b] < label[a]) label[a] = label[b], changed = true;
        }
    }
    vector<int> size(n + 1, 0);
    int biggest = 0;
    for (int v = 1; v <= n; v++) biggest = max(biggest, ++size[label[v]]);
    printf("%d\n", biggest);
}
