// Try every way to remove one letter (and no removal), checking each result from both ends.
// O(n^2): on test 13 every check runs about n/4 steps before it fails, ~1e10 steps in all.
#include <bits/stdc++.h>
using namespace std;

int n;
string s;

// does s with position skip removed (skip = -1: nothing removed) read the same both ways?
bool reads_same(int skip) {
    int m = skip < 0 ? n : n - 1;
    for (int i = 0, j = m - 1; i < j; i++, j--) {
        char a = s[i < skip || skip < 0 ? i : i + 1];
        char b = s[j < skip || skip < 0 ? j : j + 1];
        if (a != b) return false;
    }
    return true;
}

int main() {
    cin >> n >> s;
    bool ok = reads_same(-1);
    for (int k = 0; k < n && !ok; k++) ok = reads_same(k);
    cout << (ok ? "YES" : "NO") << '\n';
}
