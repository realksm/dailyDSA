Ilse calibrates a row of $n$ thermometers. For each one she writes down its signed offset $a_i$: how many tenths of a degree it reads above ($a_i > 0$) or below ($a_i < 0$) the reference. Her sheet is already sorted, so $a_1 \le a_2 \le \ldots \le a_n$.

The quality report wants the **squared** offsets instead, $a_i^2$, and wants them sorted from smallest to largest too. Squaring breaks her order: the sheet $-4, -1, 3$ becomes $16, 1, 9$, which the report must list as $1, 9, 16$.

Produce the list for the report.

## Input

The first line contains an integer $n$: the number of thermometers.

The second line contains $n$ integers $a_1, a_2, \ldots, a_n$ in non-decreasing order: the offsets.

## Output

Print the $n$ squared offsets in non-decreasing order on one line, separated by spaces.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $-10^9 \le a_i \le 10^9$
- $a_1 \le a_2 \le \ldots \le a_n$; offsets may repeat

Note that a square can exceed $2^{31}$.
