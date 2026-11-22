#include <bits/stdc++.h>
using namespace std;

string solve(int n, int k, string digits) {
    // Greedy with a stack of kept digits: a digit followed by a smaller one should go, since the
    // smaller digit then moves one place left. Pop while deletions remain, then cut the rest off the end.
    string st;
    int left = k;
    for (char d : digits) {
        while (left > 0 && !st.empty() && st.back() > d) {
            st.pop_back();
            left--;
        }
        st.push_back(d);
    }
    st.resize(st.size() - left);
    size_t nz = st.find_first_not_of('0');
    return nz == string::npos ? "0" : st.substr(nz);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    string digits;
    cin >> digits;
    cout << solve(n, k, digits) << '\n';
}
