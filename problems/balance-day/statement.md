Odile's bakery keeps a ledger of $n$ days. On day $i$ the bakery made a profit of $p_i$ euros, which is negative on a day it lost money.

She calls day $i$ a **balance day** if the total profit of all the days before it equals the total profit of all the days after it; day $i$ itself counts on neither side. An empty side totals $0$. For example, in the ledger $3, -1, 5, 4, -2$, day $3$ is a balance day: $3 + (-1) = 4 + (-2)$.

Find the first balance day.

## Input

The first line contains an integer $n$: the number of days.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the profit on each day.

## Output

Print the smallest $i$ such that day $i$ is a balance day, or `-1` if there is none. Days are numbered from $1$.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $-10^9 \le p_i \le 10^9$

Note that a total can exceed $2^{31}$.
