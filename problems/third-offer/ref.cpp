#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int n, vector<int>& p) {
    // cheap: max-heap with the ceil(i / 3) cheapest offers, so its top is the answer. rest: min-heap with
    // the others. Each offer goes to its side, then at most one offer crosses the border: O(n log n).
    priority_queue<int> cheap;
    priority_queue<int, vector<int>, greater<>> rest;
    vector<int> fair(n);
    for (int i = 1; i <= n; i++) {
        int x = p[i - 1], want = (i + 2) / 3;
        if (!cheap.empty() && x <= cheap.top()) cheap.push(x);
        else rest.push(x);
        if ((int)cheap.size() > want) rest.push(cheap.top()), cheap.pop();
        if ((int)cheap.size() < want) cheap.push(rest.top()), rest.pop();
        fair[i - 1] = cheap.top();
    }
    return fair;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> p(n);
    for (auto& _x : p) cin >> _x;
    auto _res = solve(n, p);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
