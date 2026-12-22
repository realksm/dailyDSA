#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& price) {
    // Stack of items still waiting for a discount (prices rise towards the top). A new item is the
    // first cheap-enough one for every waiting item priced >= it: pop those and take it off.
    long long total = 0;
    vector<int> st;
    for (int i = 0; i < n; i++) {
        total += price[i];
        while (!st.empty() && price[st.back()] >= price[i]) {
            total -= price[i];
            st.pop_back();
        }
        st.push_back(i);
    }
    return total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> price(n);
    for (auto& _x : price) cin >> _x;
    cout << solve(n, price) << '\n';
}
