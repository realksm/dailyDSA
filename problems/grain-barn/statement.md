A trader owns a barn with room for exactly one load of grain. She already knows the price of a load for each of the next $n$ days: on day $i$ it is $p_i$ coins, both for buying and for selling.

On a day when the barn is empty she may buy one load. On any later day she may sell it at that day's price. After every sale the barn has to be aired: on the $k$ days right after the day of the sale, she can't buy. For example, with $k = 1$, if she sells on day $2$, the earliest day she can buy again is day $4$.

She starts with an empty barn and enough money, and may trade as often as the rules allow. She can also do nothing at all.

What is the largest total profit she can make in the $n$ days?

## Input

The first line contains two integers $n$ and $k$: the number of days and the number of airing days after a sale.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the price of a load on each day.

## Output

Print the largest total profit. It is $0$ if no trade is worth making.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $0 \le k \le n$
- $1 \le p_i \le 10^9$

Note that the answer can exceed $2^{31}$.
