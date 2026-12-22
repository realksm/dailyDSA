# Monotonic stack

## How to spot it

- **"The next / previous element that is bigger (or smaller)"**: the first warmer day, the nearest taller building, the next cheaper price → one left-to-right pass with a stack.
- **"How far can each element reach while it stays the smallest (or largest)?"** → find both boundaries, the nearest smaller element on each side, from the same stack pass.
- **A sum or count over all subarrays of their minimum or maximum** → turn it around: each element is the minimum of a number of subarrays you can count from its two boundaries.
- **Build the smallest (or largest) sequence by deleting elements while keeping the order** → a greedy stack: a later, better element pushes out the worse ones in front of it.
- **Brute force is "from every element, scan left or right until something stops you"**: fine on random input, but on sorted input every scan runs to the end, $n^2 / 2 = 2 \cdot 10^{10}$ steps for $n = 2 \cdot 10^5$.

Not this pattern: the maximum or minimum of a window that slides along the array is a monotonic **deque** (elements leave from the front as well), covered in the sliding window track. For "the $k$ largest" of something, use a heap.

## Core idea

Scan left to right and keep a stack of the positions **whose answer isn't known yet**. When a new element arrives, it may be the answer for some of them: for "next greater", it answers every waiting element that is smaller than it. Those are all on top of the stack, so pop them, record the answer, then push the new element, which is still waiting itself.

Why are they all on top? Every element below the top has survived the arrival of everything above it, so it is at least as big as each of them. The stack is therefore **monotonic** (here: falling from the bottom to the top), and the elements that the new one beats form a block at the top. An element left on the stack at the end has no answer.

Each position is pushed once and popped at most once, so the whole pass is $O(n)$, even though a single step can pop many elements.

The pattern comes in three shapes:

1. **Next greater / smaller**: pop when the new element answers the top. On the ladder: [Ladder 1](#ladder-1). A circular array works the same way if you walk it twice, using index $i \bmod n$: [Ladder 2](#ladder-2).
2. **Both boundaries at once**: when position $i$ is popped by position $j$, then $j$ is $i$'s next smaller element on the right, and the element now on top of the stack is its previous smaller one on the left. So $i$ is the minimum of everything strictly between them. This gives the largest rectangle under a histogram, and the "contribution" trick: $i$ is the minimum of $L \cdot R$ subarrays, where $L$ and $R$ count the choices for the two ends. On the ladder: [Ladder 3](#ladder-3), [Ladder 4](#ladder-4).
3. **Greedy stack**: the stack holds the answer built so far; pop while the new element makes the answer better and you are still allowed to remove something. On the ladder: [Ladder 5](#ladder-5).

Equal values need a decision every time: does an equal element count as "bigger" (pop) or not (keep)? When counting over subarrays, break ties **on one side only**, or a subarray with two equal minimums is counted twice.

### Worked example

Next greater element of every value in $[2, 7, 3, 1, 5, 8]$ ($-1$ if none). The stack holds values whose answer is still unknown, bottom first.

| step | value | popped (and their answer) | stack after |
|---|---|---|---|
| 1 | 2 | none | 2 |
| 2 | 7 | 2 → 7 | 7 |
| 3 | 3 | none: 7 is bigger | 7, 3 |
| 4 | 1 | none | 7, 3, 1 |
| 5 | 5 | 1 → 5, then 3 → 5; 7 stays | 7, 5 |
| 6 | 8 | 5 → 8, then 7 → 8 | 8 |

At the end $8$ is left on the stack, so it has no next greater element. The answers are $7, 8, 5, 5, 8, -1$. The stack always falls from the bottom to the top, and every value was pushed and popped at most once.

## Template code

Next greater, in the editor template of *Shop Discounts*, solving a different example task (for each item, the distance to the next strictly more expensive item):

```cpp
#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& price) {
    // Example: for each item, how many places to the right until
    // a strictly pricier one (0 if none); return the sum.
    vector<int> st;  // indices still waiting, prices falling
    long long total = 0;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && price[st.back()] < price[i]) {
            total += i - st.back();  // i answers the top
            st.pop_back();
        }
        st.push_back(i);
    }
    return total;  // items left on the stack never find one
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
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] price) {
        // Example: for each item, how many places to the right until
        // a strictly pricier one (0 if none); return the sum.
        int[] st = new int[n];  // indices still waiting
        int top = 0;
        long total = 0;
        for (int i = 0; i < n; i++) {
            while (top > 0 && price[st[top - 1]] < price[i]) {
                top--;
                total += i - st[top];  // i answers the top
            }
            st[top++] = i;
        }
        return total;  // items left on the stack never find one
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] price = new long[n];
        for (int _i = 0; _i < price.length; _i++) price[_i] = in.nextLong();
        out.println(solve(n, price));
        out.flush();
    }

    static final PrintWriter out = new PrintWriter(new BufferedWriter(new OutputStreamWriter(System.out), 1 << 16));

    /** Fast whitespace-separated token reader. */
    static final class FastReader {
        private final InputStream in;
        private final byte[] buf = new byte[1 << 16];
        private int len = 0, ptr = 0;

        FastReader(InputStream in) { this.in = in; }

        private int read() throws IOException {
            if (ptr == len) { len = in.read(buf, 0, buf.length); ptr = 0; if (len <= 0) return -1; }
            return buf[ptr++] & 0xff;
        }

        private int skip() throws IOException {
            int c = read();
            while (c != -1 && c <= ' ') c = read();
            return c;
        }

        String next() throws IOException {
            StringBuilder sb = new StringBuilder();
            for (int c = skip(); c > ' '; c = read()) sb.append((char) c);
            return sb.toString();
        }

        long nextLong() throws IOException {
            int c = skip();
            boolean neg = c == '-';
            if (neg) c = read();
            long r = 0;
            while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = read(); }
            return neg ? -r : r;
        }

        int nextInt() throws IOException { return (int) nextLong(); }
    }
}
```

```python
import sys


def solve(n: int, price: list[int]) -> int:
    # Example: for each item, how many places to the right until
    # a strictly pricier one (0 if none); return the sum.
    st = []  # indices still waiting, prices falling
    total = 0
    for i, p in enumerate(price):
        while st and price[st[-1]] < p:
            total += i - st.pop()  # i answers the top
        st.append(i)
    return total  # items left on the stack never find one


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    price = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, price)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

Both boundaries, in the editor template of *Skyline Poster*, solving a different example task (with distinct heights, how many buildings a poster as tall as each building covers, summed up). When `j` pops position `i`, `j` is the first lower building on the right and the new top is the first lower one on the left:

```cpp
#include <bits/stdc++.h>
using namespace std;

long long solve(int n, vector<long long>& height) {
    // Example (distinct heights): for each building, how many
    // buildings a poster of its height covers; return the sum.
    vector<int> st;  // indices, heights rising to the top
    long long total = 0;
    for (int j = 0; j <= n; j++) {
        long long h = j < n ? height[j] : 0;  // 0 flushes all
        while (!st.empty() && height[st.back()] > h) {
            st.pop_back();
            // j: next lower on the right; new top: on the left
            int left = st.empty() ? -1 : st.back();
            total += j - left - 1;
        }
        st.push_back(j);
    }
    return total;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> height(n);
    for (auto& _x : height) cin >> _x;
    cout << solve(n, height) << '\n';
}
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, long[] height) {
        // Example (distinct heights): for each building, how many
        // buildings a poster of its height covers; return the sum.
        int[] st = new int[n + 1];  // heights rising to the top
        int top = 0;
        long total = 0;
        for (int j = 0; j <= n; j++) {
            long h = j < n ? height[j] : 0;  // 0 flushes all
            while (top > 0 && height[st[top - 1]] > h) {
                top--;
                // j: next lower on the right; new top: on the left
                int left = top == 0 ? -1 : st[top - 1];
                total += j - left - 1;
            }
            st[top++] = j;
        }
        return total;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        long[] height = new long[n];
        for (int _i = 0; _i < height.length; _i++) height[_i] = in.nextLong();
        out.println(solve(n, height));
        out.flush();
    }

    static final PrintWriter out = new PrintWriter(new BufferedWriter(new OutputStreamWriter(System.out), 1 << 16));

    /** Fast whitespace-separated token reader. */
    static final class FastReader {
        private final InputStream in;
        private final byte[] buf = new byte[1 << 16];
        private int len = 0, ptr = 0;

        FastReader(InputStream in) { this.in = in; }

        private int read() throws IOException {
            if (ptr == len) { len = in.read(buf, 0, buf.length); ptr = 0; if (len <= 0) return -1; }
            return buf[ptr++] & 0xff;
        }

        private int skip() throws IOException {
            int c = read();
            while (c != -1 && c <= ' ') c = read();
            return c;
        }

        String next() throws IOException {
            StringBuilder sb = new StringBuilder();
            for (int c = skip(); c > ' '; c = read()) sb.append((char) c);
            return sb.toString();
        }

        long nextLong() throws IOException {
            int c = skip();
            boolean neg = c == '-';
            if (neg) c = read();
            long r = 0;
            while (c >= '0' && c <= '9') { r = r * 10 + (c - '0'); c = read(); }
            return neg ? -r : r;
        }

        int nextInt() throws IOException { return (int) nextLong(); }
    }
}
```

```python
import sys


def solve(n: int, height: list[int]) -> int:
    # Example (distinct heights): for each building, how many
    # buildings a poster of its height covers; return the sum.
    hs = height + [0]  # the 0 at the end flushes the stack
    st = [-1]  # left wall, never popped
    total = 0
    for j, h in enumerate(hs):
        while len(st) > 1 and hs[st[-1]] > h:
            st.pop()
            # j: next lower on the right; new top: on the left
            total += j - st[-1] - 1
        st.append(j)
    return total


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    height = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, height)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

## Common mistakes

- **Storing values instead of positions.** Most answers are distances or boundaries, so push indices and look the values up. Keep values only when the index never matters.
- **`<` or `<=` when popping?** "Next strictly greater" pops elements that are smaller than the new one; "next greater or equal" also pops equal ones. Test a case with many equal values.
- **Ties counted twice.** Over all subarrays, use "strictly smaller" on one side and "smaller or equal" on the other.
- **Forgetting what's left on the stack.** Positions still on the stack at the end have no answer on the right (`-1`, full price, the wall at $n$). A sentinel value (a $0$ after the last building) flushes them in the same loop.
- **Wrong width.** If $i$'s smaller neighbours are at `left` and `right`, the stretch where $i$ is the minimum is `right - left - 1` long, and it has `(i - left) * (right - i)` subarrays.
- **Overflow.** Areas, sums of minimums and counts of subarrays go past $2^{31}$ quickly. Use `long long` / `long`, and reduce modulo after each multiplication when the answer is taken modulo a prime.
- **Circular arrays.** Walk the array twice, but push only during the first lap, or a position gets answered by itself.
