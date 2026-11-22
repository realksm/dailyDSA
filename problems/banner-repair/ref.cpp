#include <bits/stdc++.h>
using namespace std;

static bool readsSame(const string& s, int l, int r) {
    while (l < r) if (s[l++] != s[r--]) return false;
    return true;
}

bool solve(int n, string banner) {
    // Walk in from both ends. At the first mismatch one of the two letters must go:
    // skip the left one or the right one and check that the rest reads the same. O(n).
    int l = 0, r = n - 1;
    while (l < r && banner[l] == banner[r]) { l++; r--; }
    if (l >= r) return true;
    return readsSame(banner, l + 1, r) || readsSame(banner, l, r - 1);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    string banner;
    cin >> banner;
    cout << (solve(n, banner) ? "YES" : "NO") << '\n';
}
