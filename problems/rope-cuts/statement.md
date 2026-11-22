A theatre's rigging crew has $n$ coils of rope; coil $i$ is $r_i$ centimetres long. For the new show they need $m$ pieces of rope that are all **the same length** $L$, a whole number of centimetres.

Pieces are cut from the coils; a piece can't be spliced together from two coils, and leftovers are thrown away. A coil of length $r$ therefore gives $\lfloor r / L \rfloor$ pieces. For example, coils of $10$ and $7$ cm give three pieces of $L = 5$ cm (two from the first coil, one from the second), but only two of $L = 6$ cm.

What is the largest $L$ that still gives at least $m$ pieces?

## Input

The first line contains two integers $n$ and $m$: the number of coils and the number of pieces needed.

The second line contains $n$ integers $r_1, r_2, \ldots, r_n$: the coil lengths.

## Output

Print the largest whole length $L \ge 1$ such that the coils give at least $m$ pieces of length $L$, or `0` if even $L = 1$ doesn't give enough.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le m \le 10^{15}$
- $1 \le r_i \le 10^9$

Note that $m$ and the number of pieces can exceed $2^{31}$.
