# BFS and DFS

Many problems hide a graph: places, and the moves between them. **Breadth-first search** (BFS) and **depth-first search** (DFS) both visit everything you can reach from a start, once each. The difference is the order, and the order decides what you can answer.

## How to spot it

- **A map of squares, moving up, down, left and right** → every free square is a node, and its free neighbours are its edges.
- **"Fewest steps" or "earliest minute", every move costing the same** → BFS: it reaches things in order of distance.
- **"Groups", "regions" or "who can reach whom"** → BFS or DFS from every unvisited node; each start is a new group.
- **Something spreads from several places at once** → one BFS with all of them in the queue at the start.
- **The same square means different things depending on what you carry or when you arrive** → search over states: the square plus that extra piece.

Not this pattern: if moves have many different costs, a queue gives the wrong order and you need a heap (Dijkstra's algorithm). If you count the number of ways instead of the fewest steps, it is usually dynamic programming.

## Core idea

Keep a list of places you have found but not yet looked around from. Take one out, look at its neighbours, and add those you haven't seen before, **marking each one as you add it**. Every node goes in once and every edge is looked at a fixed number of times, so the whole search is $O(V + E)$. On a map that is $O(r \cdot c)$.

If the list is a **queue** (first in, first out), it is BFS. The start goes in at distance 0, its neighbours at 1, theirs at 2, and so on. The queue never holds more than two neighbouring distances, the smaller first. So the first time you reach a node, you reached it by a shortest route.

If the list is a **stack** (last in, first out), it is DFS. It also visits everything reachable, but in no useful order of distance. Use either one when only "reachable or not" matters.

The shapes you will meet:

- **Flood fill.** Scan all squares; each unvisited one starts a new region, and a search marks the whole of it. On the ladder: [Ladder 1](#ladder-1).
- **A graph given as pairs.** Build a list of neighbours for every node first, then do the same. On the ladder: [Ladder 2](#ladder-2).
- **Many starts.** Put all of them in the queue at distance 0. Each node then gets its distance to the nearest start, from a single search. On the ladder: [Ladder 3](#ladder-3).
- **Moves that cost 0 or 1.** Use a double-ended queue: a free move goes to the front, a paid one to the back. The queue stays in order. On the ladder: [Ladder 4](#ladder-4).
- **States.** When the square isn't enough to know what you can do next, make the node (square, extra). The number of nodes grows by the number of extras, so check that it still fits. On the ladder: [Ladder 5](#ladder-5).

### Worked example

Fewest steps from `S` to `E`. Squares are written as (row, column), counted from 0.

```text
S . .
# . #
. . E
```

| Take out | Distance | New squares, marked and added | Queue afterwards |
|---|---|---|---|
| (0,0) | 0 | (0,1) at 1 | (0,1) |
| (0,1) | 1 | (0,2) and (1,1) at 2 | (0,2) (1,1) |
| (0,2) | 2 | none: a wall below, the rest is marked | (1,1) |
| (1,1) | 2 | (2,1) at 3 | (2,1) |
| (2,1) | 3 | (2,0) and (2,2) at 4 | (2,0) (2,2) |
| (2,0) | 4 | none | (2,2) |
| (2,2) | 4 | this is `E` | |

The answer is 4. No square was added twice, because each one was marked when it went in.

## Template code

**Distances with BFS.** This uses the template of *Pipe Leak*, but solves a different task: the fewest steps from the top left square to the bottom right, where `#` is a wall, or $-1$. Both corners are free.

```cpp
#include <bits/stdc++.h>
using namespace std;

int solve(int r, int c, vector<string>& grid) {
    // Fewest steps from the top left square to the bottom right.
    vector<vector<int>> dist(r, vector<int>(c, -1));
    queue<pair<int, int>> q;
    dist[0][0] = 0;
    q.push({0, 0});
    const int dy[] = {-1, 1, 0, 0}, dx[] = {0, 0, -1, 1};
    while (!q.empty()) {
        auto [y, x] = q.front();
        q.pop();
        for (int d = 0; d < 4; d++) {
            int ny = y + dy[d], nx = x + dx[d];
            if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
            if (grid[ny][nx] == '#') continue;
            if (dist[ny][nx] != -1) continue;
            // mark when it goes in, not when it comes out
            dist[ny][nx] = dist[y][x] + 1;
            q.push({ny, nx});
        }
    }
    return dist[r - 1][c - 1];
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
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static int solve(int r, int c, String[] grid) {
        // Fewest steps from the top left square to the bottom right.
        int[][] dist = new int[r][c];
        for (int[] row : dist) Arrays.fill(row, -1);
        ArrayDeque<int[]> q = new ArrayDeque<>();
        dist[0][0] = 0;
        q.add(new int[] {0, 0});
        int[] dy = {-1, 1, 0, 0}, dx = {0, 0, -1, 1};
        while (!q.isEmpty()) {
            int[] at = q.poll();
            for (int d = 0; d < 4; d++) {
                int ny = at[0] + dy[d], nx = at[1] + dx[d];
                if (ny < 0 || ny >= r || nx < 0 || nx >= c) continue;
                if (grid[ny].charAt(nx) == '#') continue;
                if (dist[ny][nx] != -1) continue;
                // mark when it goes in, not when it comes out
                dist[ny][nx] = dist[at[0]][at[1]] + 1;
                q.add(new int[] {ny, nx});
            }
        }
        return dist[r - 1][c - 1];
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int r = in.nextInt();
        int c = in.nextInt();
        String[] grid = new String[r];
        for (int _i = 0; _i < grid.length; _i++) grid[_i] = in.next();
        out.println(solve(r, c, grid));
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


def solve(r: int, c: int, grid: list[str]) -> int:
    # Fewest steps from the top left square to the bottom right.
    dist = [[-1] * c for _ in range(r)]
    dist[0][0] = 0
    queue = [(0, 0)]
    for y, x in queue:  # the list grows while we walk it
        for ny, nx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
            if not (0 <= ny < r and 0 <= nx < c):
                continue
            if grid[ny][nx] == "#" or dist[ny][nx] != -1:
                continue
            # mark when it goes in, not when it comes out
            dist[ny][nx] = dist[y][x] + 1
            queue.append((ny, nx))
    return dist[r - 1][c - 1]


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    r = int(next(_it))
    c = int(next(_it))
    grid = [next(_it).decode() for _ in range(r)]
    _out.append(str(solve(r, c, grid)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

**Groups with DFS.** This uses the template of *Club Circles*, but solves a different task: count the separate groups. The stack is a plain list, so a long chain can't overflow the call stack.

```cpp
#include <bits/stdc++.h>
using namespace std;

int solve(int n, int m, vector<vector<int>>& pairs) {
    // How many separate groups are there?
    vector<vector<int>> adj(n + 1);
    for (auto& p : pairs) {
        adj[p[0]].push_back(p[1]);
        adj[p[1]].push_back(p[0]);
    }
    vector<bool> seen(n + 1, false);
    int groups = 0;
    for (int start = 1; start <= n; start++) {
        if (seen[start]) continue;
        groups++;  // nobody reached it before: a new group
        vector<int> todo = {start};
        seen[start] = true;
        while (!todo.empty()) {
            int v = todo.back();
            todo.pop_back();
            for (int u : adj[v])
                if (!seen[u]) {
                    seen[u] = true;
                    todo.push_back(u);
                }
        }
    }
    return groups;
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
```

```java
import java.io.*;
import java.util.*;

public class Main {
    static int solve(int n, int m, int[][] pairs) {
        // How many separate groups are there?
        List<List<Integer>> adj = new ArrayList<>();
        for (int v = 0; v <= n; v++) adj.add(new ArrayList<>());
        for (int[] p : pairs) {
            adj.get(p[0]).add(p[1]);
            adj.get(p[1]).add(p[0]);
        }
        boolean[] seen = new boolean[n + 1];
        int groups = 0;
        for (int start = 1; start <= n; start++) {
            if (seen[start]) continue;
            groups++; // nobody reached it before: a new group
            ArrayDeque<Integer> todo = new ArrayDeque<>();
            todo.push(start);
            seen[start] = true;
            while (!todo.isEmpty()) {
                int v = todo.pop();
                for (int u : adj.get(v))
                    if (!seen[u]) {
                        seen[u] = true;
                        todo.push(u);
                    }
            }
        }
        return groups;
    }

    public static void main(String[] args) throws IOException {
        FastReader in = new FastReader(System.in);
        int n = in.nextInt();
        int m = in.nextInt();
        int[][] pairs = new int[m][2];
        for (int[] _row : pairs)
            for (int _j = 0; _j < _row.length; _j++) _row[_j] = in.nextInt();
        out.println(solve(n, m, pairs));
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


def solve(n: int, m: int, pairs: list[list[int]]) -> int:
    # How many separate groups are there?
    adj = [[] for _ in range(n + 1)]
    for a, b in pairs:
        adj[a].append(b)
        adj[b].append(a)
    seen = [False] * (n + 1)
    groups = 0
    for start in range(1, n + 1):
        if seen[start]:
            continue
        groups += 1  # nobody reached it before: a new group
        todo = [start]
        seen[start] = True
        while todo:
            v = todo.pop()
            for u in adj[v]:
                if not seen[u]:
                    seen[u] = True
                    todo.append(u)
    return groups


def main():
    _it = iter(sys.stdin.buffer.read().split())
    _out = []
    n = int(next(_it))
    m = int(next(_it))
    pairs = [[int(next(_it)) for _ in range(2)] for _ in range(m)]
    _out.append(str(solve(n, m, pairs)))
    sys.stdout.write("\n".join(_out) + "\n")


main()
```

## Common mistakes

- **Marking a node when it comes out instead of when it goes in.** The same node is then added many times, and the queue can blow up.
- **Using DFS for fewest steps.** It finds a route, not a shortest one.
- **Deep recursion.** A winding corridor of $10^5$ squares crashes a recursive DFS in Python and Java, and often in C++. Use your own stack.
- **Mixing up rows and columns.** Check `0 <= y < r` and `0 <= x < c`, and index as `grid[y][x]`. Test on a map that isn't square.
- **One search per start.** With many starts that is far too slow. Put them all in one queue.
- **Forgetting that some nodes are never reached.** Decide what to print for them, and check for it at the end.
- **Marking the square when the state matters.** If you arrive with more left over, an earlier visit with less must not block you.
- **Removing from the front of a Python list.** `pop(0)` moves every element. Use `deque.popleft()`, or walk the list with a `for` loop.
