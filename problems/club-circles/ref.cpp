#include <bits/stdc++.h>
using namespace std;

int solve(int n, int m, vector<vector<int>>& pairs) {
    // Each student gets a list of friends. Every unvisited student starts a new circle, and a stack
    // visits all of it. Each student and each friendship is handled once: O(n + m).
    vector<vector<int>> friends(n + 1);
    for (auto& p : pairs) {
        friends[p[0]].push_back(p[1]);
        friends[p[1]].push_back(p[0]);
    }
    vector<char> seen(n + 1, 0);
    int biggest = 0;
    for (int start = 1; start <= n; start++) {
        if (seen[start]) continue;
        int size = 0;
        vector<int> todo = {start};
        seen[start] = 1;
        while (!todo.empty()) {
            int v = todo.back();
            todo.pop_back();
            size++;
            for (int u : friends[v])
                if (!seen[u]) seen[u] = 1, todo.push_back(u);
        }
        biggest = max(biggest, size);
    }
    return biggest;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<vector<int>> pairs(m, vector<int>(2));
    for (auto& _row : pairs)
        for (auto& _x : _row) cin >> _x;
    cout << solve(n, m, pairs) << '\n';
}
