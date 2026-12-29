A raffle machine prints the winning ticket numbers on one line, separated by commas. Today it ran out of ink for the commas, and only a string $s$ of $n$ digits is left.

Every ticket number is a whole number from $1$ to $k$, printed without leading zeros. The same number may appear more than once.

For example, with $k = 20$ the string `2115` can be read in three ways: `2,1,1,5` or `2,11,5` or `2,1,15`. It can't start with `21`, because $21 > 20$.

In how many ways can the commas be put back? The count can be huge, so print it modulo $10^9 + 7$.

## Input

The first line contains two integers $n$ and $k$: the number of digits and the largest ticket number.

The second line contains the string $s$ of $n$ digits. It may start with a zero.

## Output

Print the number of ways modulo $10^9 + 7$. Print $0$ if the string can't be read as a list of ticket numbers.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le k \le 10^9$
