A restaurant has $n$ starters and $m$ mains. Starter $i$ costs $a_i$ coins and main $j$ costs $b_j$ coins. A **set menu** is one starter together with one main, and it costs as much as the two of them.

For its birthday, the restaurant serves $k$ **different** set menus for free. Two menus are different if they have a different starter or a different main, even if they cost the same. To keep the bill low, the owner picks the $k$ cheapest ones.

What do these $k$ menus cost together?

## Input

The first line contains three integers $n$, $m$ and $k$: the number of starters, the number of mains and the number of free menus.

The second line contains $n$ integers $a_1, a_2, \ldots, a_n$: the prices of the starters.

The third line contains $m$ integers $b_1, b_2, \ldots, b_m$: the prices of the mains.

## Output

Print the total price of the $k$ cheapest set menus.

## Constraints

- $1 \le n, m \le 2 \cdot 10^5$
- $1 \le k \le 2 \cdot 10^5$ and $k \le n \cdot m$
- $1 \le a_i, b_j \le 10^9$

Note that the answer can exceed $2^{31}$.
