Every evening, the fish market's board shows today's price of a crate of herring, and next to it the **span**: the number of consecutive days, ending today and counting today, on which the price was at most today's price.

For example, if the prices of the last days were $7, 3, 4, 4, 9, 2$, the spans are $1, 1, 2, 3, 5, 1$: on day $4$ the price $4$ is at least the prices $3, 4, 4$ of days $2$ to $4$, but not the $7$ of day $1$.

Given the prices of $n$ days, compute the span for every day.

## Input

The first line contains an integer $n$: the number of days.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the price on each day.

## Output

Print $n$ integers on one line, separated by spaces: the span of each day.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le p_i \le 10^9$
- Prices may repeat.
