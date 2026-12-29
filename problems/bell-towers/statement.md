An old town has $n$ bells, numbered $1$ to $n$. Bell $i$ rings for the first time at minute $a_i$, and after that every $d_i$ minutes: at $a_i$, $a_i + d_i$, $a_i + 2 d_i$, and so on without end.

A tourist counts the rings, starting from the very first one. When several bells ring in the same minute, she hears them one after the other, the bell with the smaller number first, and counts each of them.

Which bell makes the $k$-th ring?

## Input

The first line contains two integers $n$ and $k$: the number of bells and the ring we ask about.

The second line contains $n$ integers $a_1, a_2, \ldots, a_n$: the minute of each bell's first ring.

The third line contains $n$ integers $d_1, d_2, \ldots, d_n$: the minutes between two rings of each bell.

## Output

Print the number of the bell that makes the $k$-th ring.

## Constraints

- $1 \le n, k \le 2 \cdot 10^5$
- $1 \le a_i, d_i \le 10^9$

Note that a ring can happen later than minute $2^{31}$.
