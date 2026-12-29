#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int m, vector<long long>& a) {
    // A max-heap always shows the fullest tank. Take it out, halve it, put it back: O((n + m) log n).
    priority_queue<long long> tanks(a.begin(), a.end());
    long long total = accumulate(a.begin(), a.end(), 0LL);
    for (int minute = 0; minute < m; minute++) {
        long long most = tanks.top();
        tanks.pop();
        tanks.push(most / 2);
        total -= most - most / 2;
    }
    return total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<long long> a(n);
    for (auto& _x : a) cin >> _x;
    cout << solve(n, m, a) << '\n';
}
