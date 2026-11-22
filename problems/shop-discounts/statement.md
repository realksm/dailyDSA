A bric-a-brac shop sells $n$ items, lined up on one long shelf from left to right; item $i$ has the price tag $p_i$.

The owner runs an odd promotion: when you buy item $i$, you get a discount equal to the price of the **first item to its right whose price is at most $p_i$**. If no item to the right is that cheap, item $i$ is sold at full price.

For example, with prices $8, 4, 6, 2, 3$, item $1$ gets $4$ off (item $2$ is the first one to its right priced at most $8$) and costs $4$; item $2$ gets $2$ off and costs $2$; item $3$ gets $2$ off and costs $4$; item $4$ has nothing cheap enough to its right and costs $2$; item $5$ costs $3$. Buying everything costs $4 + 2 + 4 + 2 + 3 = 15$.

A collector buys the whole shelf. How much does she pay?

## Input

The first line contains an integer $n$: the number of items.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the prices, from left to right.

## Output

Print the total price of all $n$ items after their discounts.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le p_i \le 10^9$
- Prices may repeat; an item priced the same as $p_i$ counts as cheap enough.

Note that the total can exceed $2^{31}$.
