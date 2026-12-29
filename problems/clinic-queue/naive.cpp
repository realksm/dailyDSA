// Slow on purpose: looks through all doctors and through the whole waiting room for every patient: O(n * (n + k)).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> a(n), u(n), d(n), start(n), freeAt(k, 0);
    for (auto& x : a) cin >> x;
    for (auto& x : u) cin >> x;
    for (auto& x : d) cin >> x;
    vector<int> waiting;  // in order of arrival
    long long now = 0;
    int next = 0;
    for (int round = 0; round < n; round++) {
        int doctor = 0;
        for (int j = 1; j < k; j++)
            if (freeAt[j] < freeAt[doctor]) doctor = j;
        now = max(now, freeAt[doctor]);
        if (waiting.empty()) now = max(now, a[next]);
        while (next < n && a[next] <= now) waiting.push_back(next++);
        int best = 0;
        for (int j = 1; j < (int)waiting.size(); j++)
            if (u[waiting[j]] > u[waiting[best]]) best = j;
        int patient = waiting[best];
        waiting.erase(waiting.begin() + best);
        start[patient] = now;
        freeAt[doctor] = now + d[patient];
    }
    for (int i = 0; i < n; i++) cout << start[i] << " \n"[i == n - 1];
}
