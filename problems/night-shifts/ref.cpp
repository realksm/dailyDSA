#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& p) {
    // Three best totals after each night: off tonight, first night in a row, second night in a row.
    // Each one only needs the three totals of the night before: O(n).
    long long off = 0, first = 0, second = 0;
    for (long long pay : p) {
        long long rest = max({off, first, second});
        second = first + pay;  // uses last night's value, so it goes before `first` changes
        first = off + pay;
        off = rest;
    }
    return max({off, first, second});
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> p(n);
    for (auto& _x : p) cin >> _x;
    cout << solve(n, p) << '\n';
}
