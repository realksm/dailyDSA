A farm is surveyed as a grid of $r$ rows and $c$ columns of square cells. A cell marked `1` is good soil and a cell marked `0` is rock or marsh.

The farmer wants to fence off one **rectangular plot** with sides along the grid lines, made only of good soil, and as large as possible. For example, in the survey

```
01101
11111
11110
00100
```

the largest plot covers rows $2$–$3$ and columns $1$–$4$: $8$ cells.

How many cells does the largest plot have?

## Input

The first line contains two integers $r$ and $c$: the size of the survey.

Each of the next $r$ lines contains a string of $c$ characters, each `0` or `1`: one row of the survey, from top to bottom.

## Output

Print the number of cells of the largest rectangle made only of `1` cells, or `0` if there is no `1` at all.

## Constraints

- $1 \le r, c$ and $r \cdot c \le 5 \cdot 10^5$
- Every character is `0` or `1`.
