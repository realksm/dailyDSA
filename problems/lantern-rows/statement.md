Along the canal hang $n$ paper lanterns in a row. Each one was given a timer: lantern $i$ lights up on day $d_i$ and stays lit from then on.

The festival committee wants to hand out $m$ photo spots. A photo spot is a group of $k$ **adjacent** lanterns that are all lit, and no lantern may belong to two spots. For example, with $k = 2$, $m = 2$ and days $1, 4, 2, 2, 3, 1$, on day $2$ the lit lanterns are $1, 3, 4$ and $6$, and only lanterns $3, 4$ form a spot. On day $3$ lantern $5$ lights up too, and lanterns $3$ to $6$ give two spots, so the answer is $3$.

What is the first day on which $m$ photo spots can be handed out?

## Input

The first line contains three integers $n$, $m$ and $k$: the number of lanterns, the number of spots and the spot size.

The second line contains $n$ integers $d_1, d_2, \ldots, d_n$: the day each lantern lights up.

## Output

Print the earliest day on which there are $m$ disjoint groups of $k$ adjacent lit lanterns, or `-1` if that never happens.

## Constraints

- $1 \le m, k \le n \le 2 \cdot 10^5$
- $1 \le d_i \le 10^9$

Note that $m \cdot k$ can exceed $2^{31}$.
