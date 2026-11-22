An old safe shows a long code of $n$ digits on its display. To reset it, a technician has to delete **exactly** $k$ of the digits; the remaining digits close up in their original order, and the safe reads them as a number. The technician wants that number to be as small as possible.

For example, from the code `5238164` with $k = 3$, deleting the `5`, the `3` and the `8` leaves `2164`, and no other choice of three digits gives less. Leading zeros don't count: deleting the `3` from `30521` (with $k = 1$) leaves `0521`, which is the number $521$.

What is the smallest number the safe can show?

## Input

The first line contains two integers $n$ and $k$: the length of the code and the number of digits to delete.

The second line contains a string of $n$ digits: the code.

## Output

Print the smallest number that can remain, without leading zeros. If nothing remains or only zeros remain, print `0`.

## Constraints

- $1 \le k \le n \le 2 \cdot 10^5$
- The code consists of the digits `0` to `9`, and may start with `0`.
