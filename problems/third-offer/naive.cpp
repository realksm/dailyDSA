// Slow on purpose: keeps a sorted list and moves every new offer to its place one step at a time: O(n^2).
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> sorted;
    for (int i = 1; i <= n; i++) {
        long long p;
        cin >> p;
        sorted.push_back(p);
        for (int j = i - 1; j > 0 && sorted[j] < sorted[j - 1]; j--) swap(sorted[j], sorted[j - 1]);
        cout << sorted[(i + 2) / 3 - 1] << " \n"[i == n];
    }
}
