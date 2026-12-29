#include <bits/stdc++.h>
using namespace std;

vector<long long> solve(int n, int k, vector<int>& arrive, vector<int>& urgency, vector<int>& need) {
    // One heap with the time each doctor is free, one with the waiting patients, most urgent first. Each
    // round moves the clock, lets in everyone who has arrived, and starts one patient: O(n log n).
    priority_queue<long long, vector<long long>, greater<>> doctors;
    for (int j = 0; j < min(n, k); j++) doctors.push(0);  // more doctors than patients never matter
    priority_queue<pair<int, int>> waiting;  // urgency, then the smaller number
    vector<long long> begin(n);
    long long now = 0;
    int next = 0;
    for (int round = 0; round < n; round++) {
        now = max(now, doctors.top());
        doctors.pop();
        if (waiting.empty()) now = max(now, (long long)arrive[next]);
        for (; next < n && arrive[next] <= now; next++) waiting.push({urgency[next], -next});
        int patient = -waiting.top().second;
        waiting.pop();
        begin[patient] = now;
        doctors.push(now + need[patient]);
    }
    return begin;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    vector<int> arrive(n);
    for (auto& _x : arrive) cin >> _x;
    vector<int> urgency(n);
    for (auto& _x : urgency) cin >> _x;
    vector<int> need(n);
    for (auto& _x : need) cin >> _x;
    auto _res = solve(n, k, arrive, urgency, need);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
