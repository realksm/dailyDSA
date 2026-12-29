A drone has photographed a nature reserve and turned the picture into a map with $r$ rows and $c$ columns. A square marked `~` is water and a square marked `.` is land.

Two water squares belong to the same **pond** if you can swim from one to the other, moving up, down, left or right through water squares only. Squares that touch only at a corner are not connected.

The rangers want to know how many ponds there are, and how many squares the biggest one covers.

## Input

The first line contains two integers $r$ and $c$: the number of rows and columns.

Each of the next $r$ lines contains a string of $c$ characters, each `~` or `.`.

## Output

Print two integers separated by a space: the number of ponds and the size of the biggest one. If there is no water, print `0 0`.

## Constraints

- $1 \le r, c \le 500$
