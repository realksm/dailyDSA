A company collects offers for a building job. They come in one after another, and the $i$-th offer asks for $p_i$ coins.

The boss distrusts offers that are very cheap, so she uses her own rule for a fair price. When $i$ offers are on the table, she sorts them from cheap to dear and points at number $\lceil i / 3 \rceil$, which is $i / 3$ rounded up. So with $1$, $2$ or $3$ offers it is the cheapest, with $4$, $5$ or $6$ offers the second cheapest, and so on. Equal offers each count on their own.

Print her fair price after every offer.

## Input

The first line contains an integer $n$: the number of offers.

The second line contains $n$ integers $p_1, p_2, \ldots, p_n$: the offers in the order they come in.

## Output

Print $n$ integers on one line, separated by spaces: the fair price after the first offer, after the first two, and so on.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le p_i \le 10^9$
