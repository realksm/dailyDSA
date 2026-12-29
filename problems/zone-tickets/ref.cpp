#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, vector<string>& grid) {
    // 0-1 breadth-first search: free steps go to the front of the deque and paid ones to the back, so
    // blocks come out in order of tickets, without a heap: O(r * c).
    vector<int> tickets(r * c, INT_MAX);
    deque<int> dq = {0};
    tickets[0] = 0;
    vector<char> done(r * c, 0);
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    while (!dq.empty()) {
        int cell = dq.front();
        dq.pop_front();
        if (done[cell]) continue;  // an older, dearer entry
        done[cell] = 1;
        int y = cell / c, x = cell % c;
        for (int d = 0; d < 4; d++) {
            int ny = y + dy[d], nx = x + dx[d];
            if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
            int cost = grid[ny][nx] != grid[y][x], next = ny * c + nx;
            if (tickets[cell] + cost >= tickets[next]) continue;
            tickets[next] = tickets[cell] + cost;
            if (cost) dq.push_back(next);
            else dq.push_front(next);
        }
    }
    return tickets[r * c - 1];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int r;
    cin >> r;
    int c;
    cin >> c;
    vector<string> grid(r);
    for (auto& _x : grid) cin >> _x;
    cout << solve(r, c, grid) << '\n';
}
