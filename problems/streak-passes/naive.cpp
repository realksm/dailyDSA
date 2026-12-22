// From every start day, extend the streak while at most k bad days are inside it.
// O(n * answer): on test 11 the streak from every start runs to the end, 2e10 steps.
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    string s;
    cin >> n >> k >> s;
    int best = 0;
    for (int st = 0; st < n; st++) {
        int bad = 0, e = st;
        while (e < n) {
            if (s[e] == 'B') {
                if (bad == k) break;
                bad++;
            }
            e++;
        }
        best = max(best, e - st);
    }
    cout << best << '\n';
}
