#include <bits/stdc++.h>
using namespace std;

int solve(int n, vector<int>& h) {
    // last[len]: the smallest last height of a kept line with len + 1 people. These never go down, so each
    // person finds their place by binary search: O(n log n).
    vector<int> last;
    for (int x : h) {
        auto it = upper_bound(last.begin(), last.end(), x);  // first one strictly taller
        if (it == last.end()) last.push_back(x);
        else *it = x;
    }
    return n - (int)last.size();
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> h(n);
    for (auto& _x : h) cin >> _x;
    cout << solve(n, h) << '\n';
}
