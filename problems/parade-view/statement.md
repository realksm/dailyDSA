$n$ spectators stand in a single line along the parade route, numbered $1$ to $n$, and everyone looks down the line towards spectator $n$. Spectator $i$ is $h_i$ centimetres tall, and no two are equally tall.

Spectator $i$ can **see** spectator $j > i$ if everyone standing strictly between them is shorter than both of them. For example, with heights $5, 2, 3, 1, 4$, spectator $1$ sees spectators $2$, $3$ and $5$: spectator $4$ is hidden behind spectator $3$, who is taller than spectator $4$.

For every spectator, count how many others they can see.

## Input

The first line contains an integer $n$: the number of spectators.

The second line contains $n$ distinct integers $h_1, h_2, \ldots, h_n$: their heights, in order along the line.

## Output

Print $n$ integers on one line, separated by spaces: for each spectator $i$, how many spectators $j > i$ they can see.

## Constraints

- $1 \le n \le 2 \cdot 10^5$
- $1 \le h_i \le 10^9$
- All heights are distinct.
