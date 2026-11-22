#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int n, int k, vector<vector<int>>& point) {
    // Keep the k best parcels seen so far in a max-heap keyed by (distance, number): a new parcel that
    // beats the worst one on top replaces it. At the end, sort the k survivors. O(n log k).
    priority_queue<pair<long long, int>> heap;
    for (int i = 0; i < n; i++) {
        long long x = point[i][0], y = point[i][1];
        pair<long long, int> p = {x * x + y * y, i + 1};
        if ((int)heap.size() < k) heap.push(p);
        else if (p < heap.top()) { heap.pop(); heap.push(p); }
    }
    vector<int> taken(k);
    for (int j = k - 1; j >= 0; j--) { taken[j] = heap.top().second; heap.pop(); }
    return taken;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    vector<vector<int>> point(n, vector<int>(2));
    for (auto& _row : point)
        for (auto& _x : _row) cin >> _x;
    auto _res = solve(n, k, point);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
