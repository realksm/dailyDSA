In a quiz league, a team's score changes after every one of the $n$ questions of the season: question $i$ changed it by $s_i$ points, which is negative when the team lost points on a wrong answer.

A sports reporter likes headlines of the form *"from question $l$ to question $r$, the team gained exactly $k$ points"*. She needs a non-empty run of consecutive questions whose changes add up to exactly $k$. For example, with changes $2, -1, 1, 2$ and $k = 2$, there are four such runs: the first $2$ on its own, $2, -1, 1$, then $-1, 1, 2$, and the last $2$ on its own.

How many runs $l \le r$ give a headline?

## Input

The first line contains two integers $n$ and $k$: the number of questions and the gain the reporter wants.

The second line contains $n$ integers $s_1, s_2, \ldots, s_n$: the score changes.

## Output

Print the number of pairs $(l, r)$ with $1 \le l \le r \le n$ and $s_l + s_{l+1} + \ldots + s_r = k$.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $-10^9 \le s_i \le 10^9$
- $-10^{15} \le k \le 10^{15}$

Note that the answer can exceed $2^{31}$.
