#include <bits/stdc++.h>
using namespace std;

vector<int> solve(int n, vector<int>& price) {
    // Keep a stack of earlier days with strictly falling prices. Today pops every day priced at most
    // today's (their spans are covered by today's); the day left on top is the last higher price.
    vector<int> span(n), st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && price[st.back()] <= price[i]) st.pop_back();
        span[i] = st.empty() ? i + 1 : i - st.back();
        st.push_back(i);
    }
    return span;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> price(n);
    for (auto& _x : price) cin >> _x;
    auto _res = solve(n, price);
    for (size_t _i = 0; _i < _res.size(); _i++) cout << (_i ? " " : "") << _res[_i];
    cout << '\n';
}
