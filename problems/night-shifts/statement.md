A hospital has published its night shifts for the next $n$ nights. The shift on night $i$ pays $p_i$ coins, and you may take any of them. There is one rule: nobody may work **three nights in a row**.

For example, if four nights pay $5, 1, 9, 8$, you can work on nights $1$, $3$ and $4$ and earn $22$ coins. Working on all four nights is not allowed.

What is the most you can earn?

## Input

The first line contains an integer $n$: the number of nights.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the pay for each night.

## Output

Print the largest total pay.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le p_i \le 10^9$

Note that the answer can exceed $2^{31}$.
