#include <bits/stdc++.h>
using namespace std;

vector<long long> solve(int n, vector<long long>& offset) {
    // The largest square sits at one of the two ends (most negative or most positive offset).
    // Compare the two ends, put the bigger square at the back of the answer and move that pointer in.
    vector<long long> sq(n);
    int l = 0, r = n - 1;
    for (int w = n - 1; w >= 0; w--) {
        long long a = offset[l] * offset[l], b = offset[r] * offset[r];
        if (a > b) { sq[w] = a; l++; }
        else { sq[w] = b; r--; }
    }
    return sq;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> offset(n);
    for (auto& _x : offset) cin >> _x;
    auto _res = solve(n, offset);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
