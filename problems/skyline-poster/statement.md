A street of $n$ buildings, each $1$ unit wide, stands side by side with no gaps; building $i$ is $h_i$ units tall. An advertising company wants to paint one rectangular poster across the fronts of the buildings.

The poster must stand on the ground, have its sides parallel to the street and the ground, and lie entirely on the buildings: it can't stick out above the roofline anywhere. It may cover several neighbouring buildings, but then it is no taller than the lowest of them. For example, with heights $1, 3, 4, 4, 2$, a poster over buildings $3$ and $4$ can be $4$ tall (area $8$), but the best one covers buildings $2$ to $4$ and is $3$ tall, for an area of $9$.

What is the largest area the poster can have?

## Input

The first line contains an integer $n$: the number of buildings.

The second line contains $n$ integers $h_1, h_2, \ldots, h_n$: their heights, from left to right.

## Output

Print the largest area of a rectangular poster that fits on the buildings.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le h_i \le 10^9$

Note that the area can exceed $2^{31}$.
