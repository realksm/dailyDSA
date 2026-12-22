#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& reel) {
    // Each metre is wound once per join it takes part in, so short reels should be joined early:
    // always join the two shortest reels (a min-heap) and put the result back. O(n log n).
    priority_queue<long long, vector<long long>, greater<long long>> heap(reel.begin(), reel.end());
    long long cost = 0;
    while (heap.size() > 1) {
        long long a = heap.top(); heap.pop();
        long long b = heap.top(); heap.pop();
        cost += a + b;
        heap.push(a + b);
    }
    return cost;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> reel(n);
    for (auto& _x : reel) cin >> _x;
    cout << solve(n, reel) << '\n';
}
