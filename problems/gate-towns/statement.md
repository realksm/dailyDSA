A kingdom has $n$ walled towns, numbered $1$ to $n$, and $m$ roads. Each road joins two towns, can be used in both directions, and takes a fixed number of minutes.

You can enter a town at any time, but you can only leave it when its gate is open. The gate of town $i$ opens for a moment at minutes $0, w_i, 2 w_i, 3 w_i, \ldots$. If you arrive exactly when the gate opens, you can leave again at once. Otherwise you wait inside for the next opening.

A messenger is in town $1$ at minute $0$ and has to get to town $n$. She is done as soon as she enters it.

What is the earliest minute she can be there?

## Input

The first line contains two integers $n$ and $m$: the number of towns and the number of roads.

The second line contains $n$ integers $w_1, w_2, \ldots, w_n$: how often each gate opens.

Each of the next $m$ lines contains three integers $x$, $y$ and $t$: a road between the towns $x$ and $y$ that takes $t$ minutes.

## Output

Print the earliest minute at which she can enter town $n$, or `-1` if there is no way to get there.

## Constraints

- $2 \le n \le 10^5$
- $1 \le m \le 2 \cdot 10^5$
- $1 \le w_i \le 10^9$
- $1 \le x, y \le n$ and $x \ne y$
- $1 \le t \le 10^9$
- There can be more than one road between the same two towns.

Note that the answer can exceed $2^{31}$.
