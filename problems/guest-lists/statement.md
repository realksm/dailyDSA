Two friends are throwing a joint party, and each of them has sent the doorman a guest list. A guest is identified by their membership number, and both lists are sorted by number, from smallest to largest, with no number appearing twice on the same list.

The doorman wants to print one wristband in a special colour for every guest who is on **both** lists. How many does he need?

## Input

The first line contains two integers $n$ and $m$: the lengths of the two lists.

The second line contains $n$ integers $a_1 < a_2 < \ldots < a_n$: the first list.

The third line contains $m$ integers $b_1 < b_2 < \ldots < b_m$: the second list.

## Output

Print the number of membership numbers that appear on both lists.

## Constraints

- $1 \le n, m \le 2 \cdot 10^5$
- $1 \le a_i, b_j \le 10^9$
- Each list is strictly increasing.
