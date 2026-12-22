A drone delivery service flies out of a depot at $(0, 0)$. This morning there are $n$ parcels, numbered $1$ to $n$; parcel $i$ goes to the point $(x_i, y_i)$.

The battery is low, so the first drone takes only the $k$ parcels whose drop points are **closest** to the depot, measured by straight-line distance $\sqrt{x_i^2 + y_i^2}$. When two parcels are equally far away, the one with the smaller number goes first.

For example, with parcels to $(3, 4)$, $(-1, 1)$, $(0, -5)$ and $(2, 0)$ and $k = 3$, the distances are $5$, $\sqrt 2$, $5$ and $2$: the drone takes parcels $2$, $4$ and $1$, and parcel $3$ waits because it is as far as parcel $1$ but has a bigger number.

List the parcels the first drone takes, nearest first.

## Input

The first line contains two integers $n$ and $k$: the number of parcels and how many the first drone takes.

Each of the next $n$ lines contains two integers $x_i$ and $y_i$: the drop point of parcel $i$.

## Output

Print $k$ parcel numbers on one line, separated by spaces: the $k$ parcels closest to the depot, in order of increasing distance, and of increasing number among equal distances.

## Constraints

- $1 \le k \le n \le 2 \cdot 10^5$
- $-10^9 \le x_i, y_i \le 10^9$
- Drop points may repeat.

Note that $x_i^2 + y_i^2$ can be as large as $2 \cdot 10^{18}$: it exceeds $2^{31}$ but fits in a signed 64-bit integer.
