For $n$ days, a charity walk crossed the country, and on day $i$ the walkers raised $a_i$ euros. Every day raised something.

For the newsletter, the organisers want to report a short burst of generosity: the **fewest consecutive days** whose donations add up to **at least** $T$ euros. For example, with $T = 9$ and donations $2, 6, 1, 8, 3$, the days $1, 8$ reach $9$, and so do $8, 3$, but no single day does, so the answer is $2$.

Find that number of days, or report that even all $n$ days together fall short.

## Input

The first line contains two integers $n$ and $T$: the number of days and the target.

The second line contains $n$ integers $a_1, a_2, \ldots, a_n$: the amount raised each day.

## Output

Print the length of the shortest stretch of consecutive days whose total is at least $T$, or `0` if there is none.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le a_i \le 10^9$
- $1 \le T \le 10^{15}$

Note that a total can exceed $2^{31}$.
