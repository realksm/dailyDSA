#include <bits/stdc++.h>
using namespace std;

int solve(int n, vector<int>& start, vector<int>& stay) {
    // Groups in order of start, and a min-heap with the return time of every boat. If the first boat back is
    // there in time, use it again; otherwise a new boat is needed: O(n log n).
    vector<pair<int, int>> groups(n);
    for (int i = 0; i < n; i++) groups[i] = {start[i], stay[i]};
    sort(groups.begin(), groups.end());
    priority_queue<long long, vector<long long>, greater<>> back;
    for (auto [s, t] : groups) {
        if (!back.empty() && back.top() <= s) back.pop();
        back.push((long long)s + t);
    }
    return back.size();
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> start(n);
    for (auto& _x : start) cin >> _x;
    vector<int> stay(n);
    for (auto& _x : stay) cin >> _x;
    cout << solve(n, start, stay) << '\n';
}
