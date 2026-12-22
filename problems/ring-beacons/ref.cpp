#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int n, vector<int>& height) {
    // Walk the ring twice (index i, beacon i % n). The stack holds beacons still waiting for a taller
    // one, heights falling to the top; a taller beacon answers them all. Push only on the first lap.
    vector<int> steps(n, -1), st;
    for (int i = 0; i < 2 * n; i++) {
        int h = height[i % n];
        while (!st.empty() && height[st.back()] < h) {
            steps[st.back()] = i - st.back();
            st.pop_back();
        }
        if (i < n) st.push_back(i);
    }
    return steps;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> height(n);
    for (auto& _x : height) cin >> _x;
    auto _res = solve(n, height);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
