# Simple 1D DP

Dynamic programming (DP) solves a big question by answering smaller versions of it first and writing the answers down. In the **one-dimensional** kind, the smaller versions stand in a row: the first $i$ items, or the amount $x$. You fill one table from left to right, and each entry needs only a few entries before it.

## How to spot it

- **"Cheapest", "most" or "how many ways", with a choice at every item** → the answer for the first $i$ items comes from the answers for fewer items.
- **Taking the best-looking option first can go wrong** → a greedy rule fails, so compare all the last steps instead.
- **What you may do next depends only on the last step or two** → keep one answer for each situation you can be in.
- **"Exactly $n$", with pieces you can use again and again** → a table from $0$ to $n$, with one entry per amount.
- **Pick items in order, each one at least as big as the one before** → for every length, keep the best last item.

Not this pattern: if one simple rule is always safe (take the cheapest, move the smaller end), it is greedy or two pointers, and no table is needed. If all moves cost the same and the places don't stand in a row, use BFS.

## Core idea

Ask one question about the finished answer: **what was the last step?** Usually there are only a few possibilities. Take that step away, and what is left is a smaller question of the same kind. It must have been solved in the best way too: if it could be done better, the whole answer could be.

That gives you four things to write down, in this order:

1. **The meaning of an entry**, in one full sentence. "`cost[i]` is the least price for the first $i$ sections."
2. **The rule**: the best over all possible last steps, or the sum over them if you count.
3. **The start**: the smallest case, usually "nothing taken yet". It is $0$ for a cost and $1$ for a count, because there is one way to do nothing.
4. **The order**: every entry must be filled after the ones it reads.

The time is the number of entries times the number of last steps. Trying every full choice instead takes exponential time, because it solves the same small questions again and again.

The shapes you will meet:

- **A few steps back.** The last step used up one or two items, so entry $i$ reads entries $i - 1$ and $i - 2$. On the ladder: [Ladder 1](#ladder-1).
- **Several situations per item.** When a single best value isn't enough to know what is allowed next, keep one best value for each situation. All the new values come from the old ones. On the ladder: [Ladder 2](#ladder-2).
- **Counting.** Add up the last steps instead of comparing them. Steps that aren't allowed add nothing. Make sure that no result is counted twice: different last steps must give different results. On the ladder: [Ladder 3](#ladder-3).
- **The best line in order.** The last item kept can follow any smaller one, which means looking back at everything: $O(n^2)$. Turn the table round instead. For every length, store the smallest last item of a line that long. These values are sorted, so a binary search finds the place of each new item: $O(n \log n)$. On the ladder: [Ladder 4](#ladder-4).
- **Amounts.** The entries are amounts, not items, and the last step is one piece of size $s$: entry $x$ reads entry $x - s$. Some amounts can't be made at all and need a mark. On the ladder: [Ladder 5](#ladder-5).

### Worked example

There are coins of $1$, $4$ and $5$. What is the smallest number of coins that makes exactly $8$?

Taking the biggest coin first gives $5 + 1 + 1 + 1$: four coins. Now fill the table. `f[x]` is the fewest coins that make $x$, and `f[0] = 0`. The last coin was a $1$, a $4$ or a $5$, so `f[x]` is one more than the smallest of `f[x-1]`, `f[x-4]` and `f[x-5]`.

| $x$ | Last coin 1 | Last coin 4 | Last coin 5 | `f[x]` |
|---|---|---|---|---|
| 1 | `f[0]` + 1 = 1 | | | 1 |
| 2 | `f[1]` + 1 = 2 | | | 2 |
| 3 | `f[2]` + 1 = 3 | | | 3 |
| 4 | `f[3]` + 1 = 4 | `f[0]` + 1 = 1 | | 1 |
| 5 | `f[4]` + 1 = 2 | `f[1]` + 1 = 2 | `f[0]` + 1 = 1 | 1 |
| 6 | `f[5]` + 1 = 2 | `f[2]` + 1 = 3 | `f[1]` + 1 = 2 | 2 |
| 7 | `f[6]` + 1 = 3 | `f[3]` + 1 = 4 | `f[2]` + 1 = 3 | 3 |
| 8 | `f[7]` + 1 = 4 | `f[4]` + 1 = 2 | `f[3]` + 1 = 4 | 2 |

The answer is 2: $4 + 4$. The table never had to guess that skipping the $5$ was right. It tried every last coin and kept the best.

## Template code

**One value that moves along the row.** This uses the template of *Toll Tickets*, but solves a different task: section $i$ now **earns** $p_i$ and costs $k$ to use. Choose one unbroken stretch of at least one section with the largest total. The last step decides: the best stretch that ends at section $i$ either continues the best one that ends at $i - 1$, or starts at $i$.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int k, vector<long long>& p) {
    // end: best total of a stretch that ends at this section.
    // It extends the stretch before it, or starts fresh.
    long long end = p[0] - k, best = end;
    for (int i = 1; i < n; i++) {
        end = max(end, 0LL) + p[i] - k;
        best = max(best, end);
    }
    return best;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int k;
    cin >> k;
    vector<long long> p(n);
    for (auto& _x : p) cin >> _x;
    cout << solve(n, k, p) << '\n';
}
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, int k, long[] p) {
        // end: best total of a stretch that ends at this section.
        // It extends the stretch before it, or starts fresh.
        long end = p[0] - k, best = end;
        for (int i = 1; i < n; i++) {
            end = Math.max(end, 0) + p[i] - k;
            best = Math.max(best, end);
        }
        return best;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int k = in.nextInt();
        long[] p = new long[n];
        for (int _i = 0; _i < p.length; _i++) p[_i] = in.nextLong();
        out.println(solve(n, k, p));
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


def solve(n: int, k: int, p: list[int]) -> int:
    # end: best total of a stretch that ends at this section.
    # It extends the stretch before it, or starts fresh.
    end = best = p[0] - k
    for i in range(1, n):
        end = max(end, 0) + p[i] - k
        best = max(best, end)
    return best


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    k = int(next(_it))
    p = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, k, p)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

**A table over amounts.** This uses the template of *Bolt Packs*, but solves a different task: ignore the prices and the voucher, and count how many of the amounts $1, 2, \ldots, n$ can be bought exactly.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int m, vector<int>& size, vector<long long>& price) {
    // can[x]: exactly x bolts can be bought.
    // 0 bolts: buy nothing.
    vector<char> can(n + 1, 0);
    can[0] = 1;
    long long count = 0;
    for (int x = 1; x <= n; x++) {
        for (int s : size)
            if (s <= x && can[x - s]) can[x] = 1;
        count += can[x];
    }
    return count;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<int> size(m);
    for (auto& _x : size) cin >> _x;
    vector<long long> price(m);
    for (auto& _x : price) cin >> _x;
    cout << solve(n, m, size, price) << '\n';
}
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, int m, int[] size, long[] price) {
        // can[x]: exactly x bolts can be bought.
        // 0 bolts: buy nothing.
        boolean[] can = new boolean[n + 1];
        can[0] = true;
        long count = 0;
        for (int x = 1; x <= n; x++) {
            for (int s : size)
                if (s <= x && can[x - s]) can[x] = true;
            if (can[x]) count++;
        }
        return count;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        int[] size = new int[m];
        for (int _i = 0; _i < size.length; _i++) size[_i] = in.nextInt();
        long[] price = new long[m];
        for (int _i = 0; _i < price.length; _i++) price[_i] = in.nextLong();
        out.println(solve(n, m, size, price));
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


def solve(n: int, m: int, size: list[int], price: list[int]) -> int:
    # can[x]: exactly x bolts can be bought.
    # 0 bolts: buy nothing.
    can = [False] * (n + 1)
    can[0] = True
    for x in range(1, n + 1):
        for s in size:
            if s <= x and can[x - s]:
                can[x] = True
                break
    return sum(can) - 1  # 0 bolts doesn't count


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    size = [int(next(_it)) for _ in range(m)]
    price = [int(next(_it)) for _ in range(m)]
    _out.append(str(solve(n, m, size, price)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

## Common mistakes

- **Starting to code without the sentence.** If you can't say what `cost[i]` means, the rule will mix two meanings. "The first $i$ items" and "ends exactly at item $i$" are different tables, and the second one needs a maximum over all entries at the end.
- **A wrong start.** With counting, `ways[0]` is $1$, not $0$. With costs, entries you haven't reached must start at "impossible", not at $0$.
- **Off by one.** `cost[i]` covers the first $i$ items, but the $i$-th item is `p[i - 1]` in the array. Check $n = 1$: the rule that looks two back must not run.
- **Overwriting a value you still need.** With several values per item, work out all the new ones from the old ones first, then store them.
- **"Impossible" that turns into a real number.** Use a value too big to be an answer, but small enough that adding to it doesn't overflow. Test for it before you print.
- **Taking the remainder too late.** Counts grow fast, so apply the modulo after every addition. Never do it when you look for a minimum or a maximum: the order is lost.
- **Mixing up "smaller" and "smaller or equal".** In the best line in order, one of them allows equal neighbours and the other doesn't. Try the input `5 5`.
- **Reading the stored last items as the line itself.** Only how many there are is right. The items may come from different lines.
- **Plain recursion.** Without a table it repeats the same questions and takes exponential time. With one, it can still be $2 \cdot 10^5$ calls deep and crash. A loop has neither problem.
