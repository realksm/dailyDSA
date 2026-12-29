#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int m, vector<int>& w, vector<vector<int>>& road) {
    // Always continue from the town with the earliest arrival: no later one can improve it, because waiting
    // and travelling only add time. A heap finds that town (Dijkstra's algorithm): O((n + m) log m).
    vector<vector<pair<int, int>>> roads(n + 1);
    for (auto& r : road) {
        roads[r[0]].push_back({r[1], r[2]});
        roads[r[1]].push_back({r[0], r[2]});
    }
    vector<long long> reach(n + 1, LLONG_MAX);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> next;
    reach[1] = 0;
    next.push({0, 1});
    while (!next.empty()) {
        auto [time, town] = next.top();
        next.pop();
        if (town == n) return time;
        if (time > reach[town]) continue;  // an old entry: this town was reached earlier
        long long gate = w[town - 1];
        long long leave = (time + gate - 1) / gate * gate;
        for (auto [to, t] : roads[town])
            if (leave + t < reach[to]) {
                reach[to] = leave + t;
                next.push({reach[to], to});
            }
    }
    return -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<int> w(n);
    for (auto& _x : w) cin >> _x;
    vector<vector<int>> road(m, vector<int>(3));
    for (auto& _row : road)
        for (auto& _x : _row) cin >> _x;
    cout << solve(n, m, w, road) << '\n';
}
