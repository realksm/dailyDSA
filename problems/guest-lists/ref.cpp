#include <bits/stdc++.h>
using namespace std;

int solve(int n, int m, vector<int>& first, vector<int>& second) {
    // Walk both sorted lists at once: the smaller of the two current numbers can't be on the
    // other list any more, so move past it; equal numbers are a shared guest. O(n + m).
    int i = 0, j = 0, both = 0;
    while (i < n && j < m) {
        if (first[i] < second[j]) i++;
        else if (first[i] > second[j]) j++;
        else { both++; i++; j++; }
    }
    return both;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<int> first(n);
    for (auto& _x : first) cin >> _x;
    vector<int> second(m);
    for (auto& _x : second) cin >> _x;
    cout << solve(n, m, first, second) << '\n';
}
