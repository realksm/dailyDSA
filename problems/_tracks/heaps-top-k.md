# Heaps and top-k

A **heap** (or priority queue) is a bag that always knows its smallest item. You can add an item or take the smallest one out in $O(\log n)$ steps, and look at the smallest one for free. A max-heap does the same for the largest. Use one when you need the smallest or largest item again and again while the items keep changing.

## How to spot it

- **"The largest" or "the smallest", asked again after every change** → a heap; sorting only helps when nothing changes.
- **"The $k$ largest", "the $k$ cheapest", "the $k$-th"** → a heap that holds only $k$ items, or $k$ steps on a heap of candidates.
- **Many lists or repeating events, each already in order** → one heap with the next item of each.
- **People, jobs or rooms: who is free first, who goes next** → a heap ordered by time, and maybe a second one ordered by importance.
- **The middle, or any fixed rank, of a growing list** → two heaps that meet at that rank.

Not this pattern: if all the items are known at the start and you go through them once, sort them. If you need the smallest value of a window that slides along, use the sliding window with a double-ended queue. If the question is "what is the smallest limit that works", use binary search.

## Core idea

A heap keeps only half an order. The smallest item is on top, and nothing is promised about the others. That is why it is cheap: adding or removing an item touches only about $\log_2 n$ others. Building a heap from $n$ items at once takes $O(n)$.

So the work is in choosing two things: **what goes into the heap**, and **what it is ordered by**. A good heap is small and holds only the items that could come next.

The shapes you will meet:

- **Take the best, change it, put it back.** The heap holds everything, and each round works on the top. On the ladder: [Ladder 1](#ladder-1).
- **Merge ordered lists.** Only the first unused item of each list can be the next one overall. Keep those in the heap. When one comes out, its successor goes in. With $n$ lists, $k$ steps take $O(k \log n)$, no matter how long the lists are. On the ladder: [Ladder 2](#ladder-2).
- **What ends first.** Go through events in order of their start, with a heap of end times. Its top says whether something is free by now. On the ladder: [Ladder 3](#ladder-3).
- **Two heaps, one border.** A max-heap holds the low part and a min-heap the high part. The two tops are the neighbours at the border. After each new item, move one item across if the sizes are off. On the ladder: [Ladder 4](#ladder-4).
- **A clock and a waiting room.** Items enter the heap only when the clock reaches them, and leave in order of importance. When nobody is waiting, jump the clock to the next arrival. On the ladder: [Ladder 5](#ladder-5).
- **A heap of size $k$.** To keep the $k$ **largest** items, use a **min**-heap. Its top is the weakest one you kept, so it is the one to throw out when a better item comes. That takes $O(n \log k)$ time and only $k$ places.

### Worked example

Merge three ordered lists and find the 5th smallest number: A = 2, 9, 10, B = 3, 4, 11 and C = 5, 6. The heap holds one number per list.

| Step | Heap before | Take out | Put in |
|---|---|---|---|
| 1 | 2 (A), 3 (B), 5 (C) | 2 (A) | 9 (A) |
| 2 | 3 (B), 5 (C), 9 (A) | 3 (B) | 4 (B) |
| 3 | 4 (B), 5 (C), 9 (A) | 4 (B) | 11 (B) |
| 4 | 5 (C), 9 (A), 11 (B) | 5 (C) | 6 (C) |
| 5 | 6 (C), 9 (A), 11 (B) | 6 (C) | nothing: C is used up |

The 5th smallest number is 6. The 10 was never looked at, because the 9 before it hadn't come out yet.

## Template code

**A heap of size $k$.** This uses the template of *Tank Relief*, but solves a different task: find the $m$-th largest amount, where $m \le n$. No valve opens.

```cpp
#include <bits/stdc++.h>
using namespace std;

long long solve(int n, int m, vector<long long>& a) {
    // A min-heap with the m largest amounts so far.
    // Its top is the smallest of them: the one to beat.
    priority_queue<long long, vector<long long>, greater<>> keep;
    for (long long x : a) {
        keep.push(x);
        if ((int)keep.size() > m) keep.pop();
    }
    return keep.top();
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    int m;
    cin >> m;
    vector<long long> a(n);
    for (auto& _x : a) cin >> _x;
    cout << solve(n, m, a) << '\n';
}
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static long solve(int n, int m, long[] a) {
        // A min-heap with the m largest amounts so far.
        // Its top is the smallest of them: the one to beat.
        PriorityQueue<Long> keep = new PriorityQueue<>();
        for (long x : a) {
            keep.add(x);
            if (keep.size() > m) keep.poll();
        }
        return keep.peek();
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        long[] a = new long[n];
        for (int _i = 0; _i < a.length; _i++) a[_i] = in.nextLong();
        out.println(solve(n, m, a));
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
from heapq import heappop, heappush


def solve(n: int, m: int, a: list[int]) -> int:
    # A min-heap with the m largest amounts so far.
    # Its top is the smallest of them: the one to beat.
    keep = []
    for x in a:
        heappush(keep, x)
        if len(keep) > m:
            heappop(keep)
    return keep[0]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    a = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, m, a)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

**A clock and a heap.** This uses the template of *Boat Hire*, but solves a different task: group $i$ stands on the pier from minute $s_i$ until just before minute $s_i + t_i$. A photographer can take a picture of one group per minute. How many groups can get one? In each minute, the best choice is the group that leaves first.

```cpp
#include <bits/stdc++.h>
using namespace std;

int solve(int n, vector<int>& start, vector<int>& stay) {
    vector<pair<int, int>> groups(n);  // start, stay
    for (int i = 0; i < n; i++) groups[i] = {start[i], stay[i]};
    sort(groups.begin(), groups.end());
    // Groups at the pier now, the one that leaves first on top.
    priority_queue<long long, vector<long long>, greater<>> leaves;
    long long now = 0;
    int next = 0, photos = 0;
    while (next < n || !leaves.empty()) {
        // Nobody here: jump to the next arrival.
        if (leaves.empty()) now = max(now, (long long)groups[next].first);
        for (; next < n && groups[next].first <= now; next++) {
            auto [s, t] = groups[next];
            leaves.push((long long)s + t);
        }
        if (leaves.top() > now) photos++, now++;
        leaves.pop();  // photographed, or already gone
    }
    return photos;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> start(n);
    for (auto& _x : start) cin >> _x;
    vector<int> stay(n);
    for (auto& _x : stay) cin >> _x;
    cout << solve(n, start, stay) << '\n';
}
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int[] start, int[] stay) {
        long[][] groups = new long[n][]; // start, stay
        for (int i = 0; i < n; i++) {
            groups[i] = new long[] {start[i], stay[i]};
        }
        Arrays.sort(groups, (x, y) -> Long.compare(x[0], y[0]));
        // Groups at the pier now, the one that leaves first on top.
        PriorityQueue<Long> leaves = new PriorityQueue<>();
        long now = 0;
        int next = 0, photos = 0;
        while (next < n || !leaves.isEmpty()) {
            // Nobody here: jump to the next arrival.
            if (leaves.isEmpty()) now = Math.max(now, groups[next][0]);
            for (; next < n && groups[next][0] <= now; next++)
                leaves.add(groups[next][0] + groups[next][1]);
            if (leaves.poll() > now) { // else: already gone
                photos++;
                now++;
            }
        }
        return photos;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int[] start = new int[n];
        for (int _i = 0; _i < start.length; _i++) start[_i] = in.nextInt();
        int[] stay = new int[n];
        for (int _i = 0; _i < stay.length; _i++) stay[_i] = in.nextInt();
        out.println(solve(n, start, stay));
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
from heapq import heappop, heappush


def solve(n: int, start: list[int], stay: list[int]) -> int:
    groups = sorted(zip(start, stay))
    # Groups at the pier now, the one that leaves first on top.
    leaves = []
    now = arrived = photos = 0
    while arrived < n or leaves:
        if not leaves:  # nobody here: jump to the next arrival
            now = max(now, groups[arrived][0])
        while arrived < n and groups[arrived][0] <= now:
            heappush(leaves, sum(groups[arrived]))
            arrived += 1
        if heappop(leaves) > now:  # else: already gone
            photos += 1
            now += 1
    return photos


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    start = [int(next(_it)) for _ in range(n)]
    stay = [int(next(_it)) for _ in range(n)]
    _out.append(str(solve(n, start, stay)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

## Common mistakes

- **The wrong kind of heap.** To keep the $k$ largest you need a min-heap, and to keep the $k$ smallest a max-heap. The top must be the item you would throw out.
- **Forgetting the default.** C++ `priority_queue` shows the **largest** item first. Java's `PriorityQueue` and Python's `heapq` show the **smallest**. In Python, store negative values to turn it round.
- **Looking at an empty heap.** Check that it isn't empty before you read the top, also after a `pop`.
- **Ties.** If equal items must come out in a fixed order, put that order into the key, for example (time, number).
- **Changing an item inside the heap.** The heap doesn't notice, and its order breaks. Take the item out and add the new version.
- **Comparing by subtraction in Java.** `(x, y) -> x - y` overflows for big values. Use `Integer.compare` or `Long.compare`.
- **Reading a heap as a sorted list.** Only the top is in its right place. To get the items in order, take them out one by one.
- **Moving the clock minute by minute.** Times go up to $10^9$. Jump straight to the next event.
- **Letting items in too late.** First add everything that has arrived by now, then choose.
