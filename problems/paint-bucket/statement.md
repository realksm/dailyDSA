Pixel is writing a tiny drawing app. The picture is a grid of $r$ rows and $c$ columns, and every cell holds a colour, written as a lowercase letter.

The paint bucket tool works like this: when you click a cell, it recolours that cell and every cell you can reach from it by stepping up, down, left or right through cells of **the same colour** as the clicked one. Before showing the result, the app wants to know how many cells will change colour.

For example, in the picture with rows `aab`, `bab` and `aaa`, clicking the top-left cell recolours all $6$ `a`s, which are connected through the middle column and the bottom row; the `b`s keep their colour.

Given the picture and the clicked cell, count the cells the bucket recolours.

## Input

The first line contains four integers $r$, $c$, $s_r$ and $s_c$: the size of the grid and the row and column of the clicked cell, numbered from $1$ (rows from the top, columns from the left).

Each of the next $r$ lines contains a string of $c$ lowercase letters: one row of the picture, from top to bottom.

## Output

Print the number of cells in the same-coloured region that contains the clicked cell, the clicked cell included.

## Constraints

- $1 \le r, c \le 500$
- $1 \le s_r \le r$ and $1 \le s_c \le c$
- Every cell is a lowercase English letter.
